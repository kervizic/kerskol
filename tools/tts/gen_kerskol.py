#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Generation des clips voix Kerskol (a lancer sur le PC Windows, GPU).

Reutilise la chaine EPROUVEE de C:\\Audiobooks\\pipeline (core.py + voix.py) :
meme recette Qwen3-TTS Base, empreinte ref_naf_D calculee une fois, seed 1234,
cap_tokens anti-emballement, crete < -40 dB => MUET, regen multi-graines. Ajoute
la couche Kerskol : catalogue par cles logiques, identite par hash du texte
nettoye, encodage web MP3 et manifest JSON.

Sortie :
  <out>/<voice>/<clip_id>.wav   (intermediaire PCM16 24k mono)
  <out>/<voice>/<clip_id>.mp3   (livrable web : loudnorm -18 LUFS/-1.5 dBTP, 64k mono 24k)
  <out>/manifest.json           (voice, format, clips{id:{text,ms,cat}}, keys{key:id})
  <out>/journal.json            (progression/reprise, controles)
  <out>/avancement.txt          (une ligne lisible : fait/total, derniere cle,
                                 cadence, fin estimee ; reecrite a chaque clip)
  <cache>/<h>.npy + <h>.json    (--cache-phrases : une PHRASE de parole V2
                                 synthetisee une seule fois, reutilisee telle
                                 quelle par toutes les corrections qui la disent)

Controles par bloc (recette + adaptation Manu) :
  - MUET    : crete < -40 dB
  - EMBALLE : duree >= 95% du plafond cap/12
  - SUSPECT : duree hors [0.5 ; 1.7] x (caracteres/20.3) s
              -> pour les textes TRES COURTS (< 15 caracteres : un nombre,
                 « Bravo »), la duree attendue est peu fiable : on ELARGIT le
                 seuil a [0.3 ; 3.0] x et on borne en absolu [0.25 s ; 6 s].
  Regen graines 1234 -> 4321 -> 2025 -> 777 -> 9999, on garde la 1re qui passe ;
  backup horodate du wav AVANT tout ecrasement.

Usage (PC Windows, venv C:\\Audiobooks\\venv) :
  python gen_kerskol.py --out C:\\kerskol-tts\\sortie [--pilot] [--only KEY,KEY]
                        [--keys-file cles.txt[,autres.txt]] [--cache-phrases DIR]
  --keys-file : l'ORDRE des fichiers puis des lignes est l'ordre de generation
  (ex. pilote d'abord, puis la liste complete ; les doublons sont ignores).
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import subprocess
import sys
import time
from datetime import datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent
# modules Kerskol (a cote de ce script)
sys.path.insert(0, str(HERE))
# chaine audiobook eprouvee
sys.path.insert(0, r"C:\Audiobooks")
sys.path.insert(0, r"C:\Audiobooks\pipeline")

from catalogue import construire                     # noqa: E402
from nettoyage import VOICE_VERSION, clip_id, nettoyer, nettoyer_parle  # noqa: E402
from respelling import CLIPS_FIGES                    # noqa: E402

SEUIL_COURT = 15          # caracteres : en-deca, duree peu fiable
PAUSE_ETAPE = 0.55        # s de silence entre deux etapes (parole V2 multi-lignes)
# Duree attendue d'un texte V2 multi-lignes, mesuree le 05/12 sur les 1 518
# corrections « pourquoi » (moindres carres) : 16,8 car/s + 1,65 s par ligne
# (chaque ligne est synthetisee a part : silences d'attaque/fin + PAUSE_ETAPE).
# L'ancienne regle (20,3 car/s + 0,55 s par pause) sous-estimait de ~1,75x :
# 1 110 SUSPECT pour 1 518 clips sans defaut ; avec celle-ci, 0 hors [0,5 ; 1,7].
DEBIT_V2 = 16.8           # car/s
COUT_LIGNE_V2 = 1.65      # s par ligne
SEEDS = [1234, 4321, 2025, 777, 9999]
BITRATE = "64k"


def _log(msg: str) -> None:
    print(f"[{datetime.now().strftime('%H:%M:%S')}] {msg}", flush=True)


def _gpu_util() -> int | None:
    """Utilisation GPU en % (None si nvidia-smi indisponible)."""
    try:
        out = subprocess.run(
            ["nvidia-smi", "--query-gpu=utilization.gpu", "--format=csv,noheader,nounits"],
            capture_output=True, text=True, timeout=10)
        return int(out.stdout.strip().splitlines()[0])
    except Exception:
        return None


def _wait_for_gpu(thresh: int = 25, interval: float = 5.0, cap_s: float = 1800.0) -> None:
    """Attend que le GPU soit LIBRE (util <= thresh sur 2 lectures) avant de
    generer. Ne tue JAMAIS aucun processus : on patiente poliment. Notre propre
    process est inactif entre deux clips (util ~0) ; on n'attend donc que lorsqu'un
    processus ETRANGER occupe le GPU. Repli : apres cap_s, on continue quand meme."""
    t0 = time.time()
    bas = 0
    annonce = False
    while time.time() - t0 < cap_s:
        u = _gpu_util()
        if u is None:
            return
        if u <= thresh:
            bas += 1
            if bas >= 2:
                return
        else:
            bas = 0
            if not annonce:
                _log(f"GPU occupe ({u}%) par un autre process : attente (aucun kill)...")
                annonce = True
        time.sleep(interval)


def duree_attendue(texte: str, sig_per_sec: float) -> float:
    """Duree attendue (s) : regle prod (un bloc) ou V2 (une etape par ligne)."""
    if "\n" in texte:
        return len(texte) / DEBIT_V2 + COUT_LIGNE_V2 * (texte.count("\n") + 1)
    return len(texte) / sig_per_sec


def _bornes_suspect(n_signes: int, att: float, cat: str = "") -> tuple[float, float]:
    """Intervalle de duree acceptable (s).

    Textes TRES COURTS (< 15 car) ET BRIQUES d'assemblage (nombres, operateurs) :
    la duree attendue (caracteres/20,3) est peu fiable (« cent quatre-vingts »
    dure ~1,5 s mais att ~0,8 s -> faux SUSPECT -> regens inutiles). On n'utilise
    donc que des bornes ABSOLUES larges [0,25 s ; 6 s] ; MUET (< -40 dB) et EMBALLE
    (>= 95% du plafond) restent les vrais garde-fous. Au-dela, regle nominale
    [0,5 ; 1,7] x att (phrases : dictees, messages, consignes, titres)."""
    if n_signes < SEUIL_COURT or cat in ("nombre", "operateur"):
        return (0.25, 6.0)
    return (0.5 * att, 1.7 * att)


def generer_texte(engine, texte: str, seed: int):
    """Synthese d'un texte prononce. Une seule ligne : un bloc (prod, inchange).
    Plusieurs lignes (parole V2 : une etape de calcul par ligne) : chaque ligne
    est synthetisee a part avec la meme graine, puis collee avec PAUSE_ETAPE de
    silence (vraie pause entre les etapes, demandee par Manu le 01/12). MUET /
    EMBALLE si UNE ligne l'est. Renvoie le tuple de VoixEngine.generer_bloc."""
    lignes = texte.split("\n")
    if len(lignes) == 1:
        return engine.generer_bloc(texte, seed=seed)
    import numpy as np
    morceaux, cap_tot, crete, muet, emballe, sr = [], 0, -200.0, False, False, None
    for i, l in enumerate(lignes):
        w, sr, cap, d, pk, m, e = engine.generer_bloc(l, seed=seed)
        if i:
            morceaux.append(np.zeros(int(sr * PAUSE_ETAPE), dtype=np.asarray(w).dtype))
        morceaux.append(np.asarray(w))
        cap_tot += cap
        crete = max(crete, pk)
        muet = muet or m
        emballe = emballe or e
    w = np.concatenate(morceaux)
    return w, sr, cap_tot, len(w) / sr, crete, muet, emballe


class CachePhrases:
    """Cache disque des PHRASES de parole V2 (une ligne = une etape).

    Une meme phrase (« On double. », « Unités. », « On additionne colonne par
    colonne, en commençant par les unités. ») revient dans des centaines de
    corrections : elle est synthetisee UNE fois (premiere graine sans defaut
    MUET / EMBALLE) puis reutilisee telle quelle -> moins de calcul et une voix
    reguliere. Cle = (voix, texte exact de la ligne). Ecriture atomique (.npy +
    .json), donc reprenable apres un arret brutal."""

    def __init__(self, dossier: Path, voice: str):
        self.dossier = dossier
        self.voice = voice
        dossier.mkdir(parents=True, exist_ok=True)
        self.lus = 0       # phrases reprises du cache (cette session)
        self.crees = 0     # phrases synthetisees (cette session)

    def _base(self, ligne: str) -> Path:
        h = hashlib.sha1(f"{self.voice}\n{ligne}".encode("utf-8")).hexdigest()[:20]
        return self.dossier / h

    def taille(self) -> int:
        return sum(1 for _ in self.dossier.glob("*.json"))

    def lire(self, ligne: str):
        import numpy as np
        b = self._base(ligne)
        js, npy = b.with_suffix(".json"), b.with_suffix(".npy")
        if not (js.exists() and npy.exists()):
            return None
        try:
            meta = json.loads(js.read_text(encoding="utf-8"))
            if meta.get("texte") != ligne:
                return None
            w = np.load(str(npy))
        except Exception:
            return None
        self.lus += 1
        return w, meta

    def ecrire(self, ligne: str, w, meta: dict) -> None:
        import numpy as np
        b = self._base(ligne)
        tmp = b.with_name(b.name + ".partiel.npy")
        np.save(str(tmp), np.asarray(w))
        os.replace(tmp, b.with_suffix(".npy"))
        _ecrire_atomic(b.with_suffix(".json"), {**meta, "texte": ligne})
        self.crees += 1


def generer_texte_cache(engine, texte: str, seeds: list[int], cache: CachePhrases):
    """Comme generer_texte, mais phrase par phrase AVEC cache : chaque ligne
    prend la 1re graine sans defaut (MUET / EMBALLE), est memorisee, puis
    reutilisee. Une ligne seule (texte d'une phrase) passe aussi par le cache.
    Renvoie (w, sr, cap, duree, crete, muet, emballe, graines)."""
    import numpy as np
    morceaux, cap_tot, crete, muet, emballe, sr, graines = [], 0, -200.0, False, False, None, []
    for i, l in enumerate(texte.split("\n")):
        lu = cache.lire(l)
        if lu is None:
            meilleur = None
            for sd in seeds:
                w, sr_l, cap, d, pk, m, e = engine.generer_bloc(l, seed=sd)
                ok = not m and not e
                if meilleur is None or ok:
                    meilleur = (w, sr_l, cap, pk, m, e, sd)
                if ok:
                    break
            w, sr_l, cap, pk, m, e, sd = meilleur
            meta = {"seed": sd, "sr": int(sr_l), "cap": int(cap), "crete_db": float(pk),
                    "muet": bool(m), "emballe": bool(e)}
            cache.ecrire(l, w, meta)
        else:
            w, meta = lu
        sr = meta["sr"]
        w = np.asarray(w)
        if i:
            morceaux.append(np.zeros(int(sr * PAUSE_ETAPE), dtype=w.dtype))
        morceaux.append(w)
        cap_tot += meta["cap"]
        crete = max(crete, meta["crete_db"])
        muet = muet or meta["muet"]
        emballe = emballe or meta["emballe"]
        graines.append(meta["seed"])
    w = np.concatenate(morceaux)
    return w, sr, cap_tot, len(w) / sr, crete, muet, emballe, graines


def lire_cles(keys_file: str) -> list[str]:
    """Cles a generer, dans l'ordre (plusieurs fichiers separes par des
    virgules : on les enchaine, doublons ignores ; # = commentaire)."""
    vues: dict[str, None] = {}
    for f in keys_file.split(","):
        for l in Path(f.strip()).read_text(encoding="utf-8").splitlines():
            l = l.strip()
            if l and not l.startswith("#"):
                vues.setdefault(l, None)
    return list(vues)


def ecrire_avancement(path: Path, fait: int, total: int, session: int, cle: str,
                      durees: list[float], cache: "CachePhrases | None") -> None:
    """Une ligne lisible (et parsable) : ou en est la generation."""
    maintenant = datetime.now()
    rec = durees[-30:]
    cad = sum(rec) / len(rec) if rec else 0.0
    reste = max(total - fait, 0)
    fin = (datetime.fromtimestamp(maintenant.timestamp() + cad * reste).strftime("%Y-%m-%d %H:%M")
           if cad and reste else ("fini" if not reste else "?"))
    ph = (f" | phrases en cache {cache.taille()} (reprises {cache.lus}, creees {cache.crees})"
          if cache else "")
    ligne = (f"maj {maintenant.strftime('%Y-%m-%d %H:%M:%S')} | fait {fait}/{total} "
             f"| cette session {session} | derniere {cle} | cadence {cad:.1f} s/clip "
             f"(30 derniers) | fin estimee {fin} (heure du PC){ph}\n")
    tmp = path.with_name(path.name + ".partiel")
    tmp.write_text(ligne, encoding="utf-8")
    os.replace(tmp, path)


def _encoder_mp3(wav: Path, mp3: Path, core) -> None:
    """WAV -> MP3 web : loudnorm EBU R128 (-18 LUFS / -1.5 dBTP), mono 24k, 64k."""
    tmp = mp3.parent / f".{mp3.stem}.partiel.mp3"
    cmd = [core.ffmpeg_bin(), "-y", "-hide_banner", "-loglevel", "error",
           "-i", str(wav), "-af", core.loudnorm_filter(),
           "-ac", "1", "-ar", str(core.SR), "-c:a", "libmp3lame",
           "-b:a", BITRATE, str(tmp)]
    rc, _, err = core.run_cap(cmd)
    if rc != 0:
        raise RuntimeError(f"ffmpeg mp3 rc={rc} : {err[:200]}")
    os.replace(tmp, mp3)


def generer(out_dir: Path, pilot: bool, only: set[str] | None, force: bool = False,
            ref_json: str | None = None, voice: str | None = None,
            wait_gpu: bool = False, frags_only: bool = False,
            keys_file: str | None = None, regen_suspect: bool = True,
            seeds: list[int] | None = None, cache_dir: str | None = None) -> dict:
    import core
    from voix import VoixEngine

    voice = voice or VOICE_VERSION
    vdir = out_dir / voice
    vdir.mkdir(parents=True, exist_ok=True)
    manifest_path = out_dir / "manifest.json"
    journal_path = out_dir / "journal.json"

    manifest = {"voice": voice, "format": "mp3", "sample_rate": core.SR,
                "bitrate": BITRATE, "clips": {}, "keys": {}}
    if manifest_path.exists():
        try:
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
            manifest.setdefault("clips", {}); manifest.setdefault("keys", {})
        except Exception:
            pass

    clips = construire(pilot=pilot)
    if only:
        clips = [c for c in clips if c["key"] in only]
    if keys_file:  # liste(s) de cles : filtre ET ordre de generation
        ordre = {k: i for i, k in enumerate(lire_cles(keys_file))}
        clips = sorted((c for c in clips if c["key"] in ordre), key=lambda c: ordre[c["key"]])
    if frags_only:  # ne generer QUE les fragments de correction (frag:<slug>)
        clips = [c for c in clips if c["cat"] == "fragment"]
    _log(f"catalogue : {len(clips)} cles ({'pilote' if pilot else 'complet'})")

    engine = VoixEngine(ref_json=ref_json) if ref_json else VoixEngine()  # modele + empreinte a la 1re gen
    journal = {"maj": None, "faits": 0, "total": len(clips),
               "muets": [], "emballes": [], "suspects": [], "echecs": []}
    t0 = time.time()
    gen_total = 0.0
    n_gen = 0
    cache = CachePhrases(Path(cache_dir), voice) if cache_dir else None
    avancement = out_dir / "avancement.txt"

    def _deja(c) -> bool:
        # cid du texte prononce ACTUEL (05/12) : un texte change (milliers en
        # lettres) n'est pas « deja fait » meme si l'ancien mp3 de la cle existe.
        cid = clip_id(nettoyer_parle(c.get("spoken") or c["text"]), voice)
        if manifest["keys"].get(c["key"]) not in (None, cid):
            return False
        m = vdir / f"{cid}.mp3" if cid else None
        return bool(cid and cid in manifest["clips"] and m.exists() and m.stat().st_size > 400)

    fait = 0 if force else sum(1 for c in clips if _deja(c) or c["key"] in CLIPS_FIGES)
    durees: list[float] = []
    _log(f"deja faits : {fait}/{len(clips)}")

    for idx, c in enumerate(clips, 1):
        key, cat = c["key"], c["cat"]
        if key in CLIPS_FIGES:  # fichier choisi a l'ecoute : jamais regenere (deploy_lot PINNED_DIR)
            continue
        texte = nettoyer_parle(c.get("spoken") or c["text"])
        cid = clip_id(texte, voice)
        manifest["keys"][key] = cid
        mp3 = vdir / f"{cid}.mp3"
        wav = vdir / f"{cid}.wav"

        # reprise : clip deja encode (sauf regeneration forcee)
        if not force and mp3.exists() and mp3.stat().st_size > 400 and cid in manifest["clips"]:
            continue

        att = duree_attendue(texte, core.SIG_PER_SEC)
        lo, hi = _bornes_suspect(len(texte), att, cat)

        if wait_gpu:
            _wait_for_gpu()

        t_clip = time.time()
        meilleur = None
        if cache is not None:
            t = time.time()
            w, sr, cap, d, pk, muet, emballe, graines = generer_texte_cache(
                engine, texte, seeds or SEEDS, cache)
            gen_total += time.time() - t; n_gen += 1
            sd = graines[0] if len(set(graines)) == 1 else "+".join(map(str, sorted(set(graines))))
            meilleur = (sd, w, sr, cap, d, pk, muet, emballe, not (lo <= d <= hi))
        for sd in ([] if cache is not None else (seeds or SEEDS)):
            t = time.time()
            w, sr, cap, d, pk, muet, emballe = generer_texte(engine, texte, sd)
            gen_total += time.time() - t; n_gen += 1
            suspect = not (lo <= d <= hi)
            # --sans-regen-suspect : la duree attendue (caracteres/20,3) sous-estime
            # la prose a chiffres (« 2 000 + 792 ») -> SUSPECT quasi systematique,
            # 5 graines pour garder in fine la 1234. On ne regenere alors que sur
            # vrai defaut (MUET / EMBALLE) ; SUSPECT reste trace dans le journal.
            ok = (not muet) and (not emballe) and (not suspect or not regen_suspect)
            if meilleur is None or ok:
                meilleur = (sd, w, sr, cap, d, pk, muet, emballe, suspect)
            if ok:
                break

        sd, w, sr, cap, d, pk, muet, emballe, suspect = meilleur
        # backup avant ecrasement eventuel
        if wav.exists():
            bdir = out_dir / "_backup" / datetime.now().strftime("%Y%m%d-%H%M")
            bdir.mkdir(parents=True, exist_ok=True)
            (bdir / wav.name).write_bytes(wav.read_bytes())

        # ecriture atomique du wav puis encodage mp3
        import soundfile as sf
        tmp = vdir / f".{cid}.partiel.wav"
        sf.write(str(tmp), w, sr, format="WAV", subtype="PCM_16")
        os.replace(tmp, wav)
        _encoder_mp3(wav, mp3, core)
        ms = int(round(d * 1000))

        manifest["clips"][cid] = entree_manifest(key, c["text"], texte, ms, cat)
        if muet:    journal["muets"].append({"key": key, "cid": cid, "crete_db": round(pk, 1)})
        if emballe: journal["emballes"].append({"key": key, "cid": cid, "duree_s": round(d, 2), "cap": cap})
        if suspect: journal["suspects"].append({"key": key, "cid": cid, "duree_s": round(d, 2),
                                                 "bornes": [round(lo, 2), round(hi, 2)], "n": len(texte)})
        journal["faits"] += 1
        journal["maj"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        _log(f"{idx:4d}/{len(clips)} {cat:9s} {key:18s} {d:4.1f}s seed={sd} "
             f"crete {pk:5.1f}dB{'  MUET' if muet else ''}"
             f"{'  EMBALLE' if emballe else ''}{'  SUSPECT' if suspect else ''}")

        # persistance incrementale (reprise)
        _ecrire_atomic(manifest_path, manifest)
        _ecrire_atomic(journal_path, journal)
        fait += 1
        durees.append(time.time() - t_clip)
        ecrire_avancement(avancement, fait, len(clips), journal["faits"], key, durees, cache)

    # recomptage final : deux cles au MEME texte prononce partagent un clip
    # (meme cid) ; la 2e est sautee sans etre comptee -> « fait 1515/1518 » a
    # vie et boucle de relance infinie. On compte donc les cles servies.
    if not force:
        fait = sum(1 for c in clips if _deja(c) or c["key"] in CLIPS_FIGES)
    ecrire_avancement(avancement, fait, len(clips), journal["faits"],
                      clips[-1]["key"] if clips else "-", durees, cache)

    dt = time.time() - t0
    rtf = (gen_total / n_gen) if n_gen else 0.0
    journal["duree_totale_s"] = round(dt, 1)
    journal["gen_moyenne_par_essai_s"] = round(rtf, 2)
    _ecrire_atomic(journal_path, journal)
    _log(f"TERMINE : {journal['faits']} clips en {dt/60:.1f} min, "
         f"{len(journal['muets'])} muets, {len(journal['emballes'])} emballes, "
         f"{len(journal['suspects'])} suspects, {len(journal['echecs'])} echecs ; "
         f"~{rtf:.1f}s/essai")
    return journal


def entree_manifest(key: str, affiche: str, texte: str, ms: int, cat: str) -> dict:
    """Entree clips[cid] du manifest.

    Le front retrouve un clip PROSE (txt:) par clips[].text == nettoyer(affichage)
    (manifest.ts : urlPourTexte). Si le respelling change le texte prononce (signe
    « + » -> « plusse »), on garde donc l'AFFICHAGE nettoye dans « text » et on
    trace le texte prononce dans « spoken ». Les autres cles (num:, op:, frag:...)
    sont jouees par cle : « text » reste le texte prononce, comme avant."""
    if key.startswith("txt:"):
        aff = nettoyer(affiche)
        if aff != texte:
            return {"text": aff, "spoken": texte, "ms": ms, "cat": cat}
    return {"text": texte, "ms": ms, "cat": cat}


def _ecrire_atomic(path: Path, obj) -> None:
    tmp = path.with_suffix(path.suffix + ".partiel")
    tmp.write_text(json.dumps(obj, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, path)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--pilot", action="store_true")
    ap.add_argument("--only", default=None, help="cles separees par des virgules")
    ap.add_argument("--force", action="store_true",
                    help="regenere meme si deja present (regen pilotee par relecture)")
    ap.add_argument("--ref", default=None,
                    help="fiche voix JSON (clonage). Defaut : ref_naf_D. Pour C1_s33 : ref_c1s33.json")
    ap.add_argument("--voice", default=None,
                    help="version de voix (sous-dossier + manifest.voice). Defaut : VOICE_VERSION")
    ap.add_argument("--wait-gpu", action="store_true",
                    help="attendre que le GPU soit libre avant chaque clip (ne tue jamais)")
    ap.add_argument("--sans-regen-suspect", action="store_true",
                    help="ne pas changer de graine pour un clip seulement SUSPECT (duree)")
    ap.add_argument("--seeds", default=None,
                    help="graines a essayer dans l'ordre (ex. 4321,2025) ; defaut 1234,4321,2025,777,9999")
    ap.add_argument("--keys-file", default=None,
                    help="fichier(s) texte separes par des virgules : une cle par ligne ; "
                         "l'ordre des fichiers et des lignes = ordre de generation")
    ap.add_argument("--cache-phrases", default=None,
                    help="dossier cache des phrases (parole V2) : chaque phrase est "
                         "synthetisee une fois puis reutilisee")
    ap.add_argument("--frags-only", action="store_true",
                    help="ne generer que les fragments de correction (cat=fragment)")
    a = ap.parse_args(argv)
    only = set(x.strip() for x in a.only.split(",") if x.strip()) if a.only else None
    generer(Path(a.out), a.pilot, only, force=a.force, ref_json=a.ref, voice=a.voice,
            wait_gpu=a.wait_gpu, frags_only=a.frags_only, keys_file=a.keys_file,
            regen_suspect=not a.sans_regen_suspect,
            seeds=[int(x) for x in a.seeds.split(",")] if a.seeds else None,
            cache_dir=a.cache_phrases)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
