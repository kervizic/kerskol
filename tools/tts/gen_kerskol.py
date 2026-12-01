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
                        [--keys-file cles.txt]
"""
from __future__ import annotations

import argparse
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
            seeds: list[int] | None = None) -> dict:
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
    if keys_file:  # liste de cles (une par ligne, # = commentaire)
        voulues = {l.strip() for l in Path(keys_file).read_text(encoding="utf-8").splitlines()
                   if l.strip() and not l.lstrip().startswith("#")}
        clips = [c for c in clips if c["key"] in voulues]
    if frags_only:  # ne generer QUE les fragments de correction (frag:<slug>)
        clips = [c for c in clips if c["cat"] == "fragment"]
    _log(f"catalogue : {len(clips)} cles ({'pilote' if pilot else 'complet'})")

    engine = VoixEngine(ref_json=ref_json) if ref_json else VoixEngine()  # modele + empreinte a la 1re gen
    journal = {"maj": None, "faits": 0, "total": len(clips),
               "muets": [], "emballes": [], "suspects": [], "echecs": []}
    t0 = time.time()
    gen_total = 0.0
    n_gen = 0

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

        att = len(texte) / core.SIG_PER_SEC + PAUSE_ETAPE * texte.count("\n")
        lo, hi = _bornes_suspect(len(texte), att, cat)

        if wait_gpu:
            _wait_for_gpu()

        meilleur = None
        for sd in (seeds or SEEDS):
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
                    help="fichier texte : une cle par ligne (lot cible, ex. lot plusse)")
    ap.add_argument("--frags-only", action="store_true",
                    help="ne generer que les fragments de correction (cat=fragment)")
    a = ap.parse_args(argv)
    only = set(x.strip() for x in a.only.split(",") if x.strip()) if a.only else None
    generer(Path(a.out), a.pilot, only, force=a.force, ref_json=a.ref, voice=a.voice,
            wait_gpu=a.wait_gpu, frags_only=a.frags_only, keys_file=a.keys_file,
            regen_suspect=not a.sans_regen_suspect,
            seeds=[int(x) for x in a.seeds.split(",")] if a.seeds else None)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
