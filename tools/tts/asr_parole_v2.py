#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Controle ASR du pilote parole V2 (corrections de maths, 01/12). PC Windows, CPU.

Pour chaque cle du fichier de cles : transcrit le clip (whisper small, CPU int8,
langue fr) et verifie, par rapport au texte PRONONCE (manifest clips[].spoken) :
  - mots : WER (toks : chiffres -> lettres, ponctuation ignoree) ;
  - signes dits en lettres ENTENDUS : chaque « egale / fois / moins / divise /
    plus / plus grand / plus petit » attendu est present au moins autant de fois ;
  - clip COMPLET : les 3 derniers mots attendus sont a la fin de la transcription.
OK = WER <= 0,15 ET signes OK ET complet. Ecrit <out>/asr_parole_v2.json.

Clip refuse sur la transcription d'un bloc : 2e lecture PHRASE PAR PHRASE
(decoupe sur les silences >= 0,4 s, la pause entre etapes est de 0,55 s).
Sur un clip entier, whisper ecrit les nombres en chiffres et se laisse porter
par le contexte : « 8 plusse 4 egale 12 » au milieu de « fois » devient
« 8 × 4 egale 12 » (verifie le 04/12 : la meme phrase seule donne « 8 plus 4 »).
Le clip est accepte si l'une des deux lectures est OK (mode « phrases »).

--avis2 medium (05/12) : clip encore refuse -> 3e lecture par whisper medium
(GPU si dispo : KERSKOL_ASR_AVIS2_DEVICE=cuda, DLL cuBLAS de torch dans le PATH).
Sur les 67 refus du 04/12, medium a reconnu 31 clips justes que small
transcrivait mal (« 674 » pour « six cent soixante-quatre », « 7 × 4 »...).
--reverdict : recalcule les verdicts depuis les transcriptions deja stockees
(sans audio), apres un changement de normaliser().

Reprenable : les cles deja controlees (meme cid dans asr_parole_v2.json) sont
sautees ; le rapport est ecrit tous les 10 clips. --max N : au plus N nouveaux
clips par appel (traitement par lots).

Usage : python asr_parole_v2.py --out C:\\kerskol-tts\\sortie_signes_v2 --keys-file cles.txt [--max 200]
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

from nombres_fr import NOMS_FEMININS, grand_nombre_en_lettres
from toks import toks

SIGNES = ["égale", "fois", "moins", "divisé", "plus", "grand", "petit", "proche", "mille"]  # mille : 05/12


def normaliser(t: str) -> list[str]:
    """Texte (attendu ou entendu) -> mots comparables."""
    t = t.replace("plusse", "plus")
    # ce que whisper ecrit parfois en symboles
    t = re.sub(r"(?<=\d)\s*[x×]\s*(?=\d)", " fois ", t)
    t = re.sub(r"(?<=\d)\s*/\s*(?=\d)", " divisé par ", t)
    t = t.replace("÷", " divisé par ").replace("=", " égale ").replace("+", " plus ")
    t = re.sub(r"(?<=\d)\s*[−–—-]\s*(?=\d)", " moins ", t)
    t = re.sub(r"(\d+),(\d\d) ?€", r"\1 euros \2", t)          # 26,50 € -> 26 euros 50
    t = re.sub(r"(\d) ?h ?(\d\d)\b", r"\1 heures \2", t)        # 8h30
    abr = {"km": "kilomètres", "cm": "centimètres", "mm": "millimètres", "m": "mètres",
           "kg": "kilos", "g": "grammes", "h": "heures", "min": "minutes",
           "cl": "centilitres", "dl": "décilitres", "l": "litres"}
    t = re.sub(r"(\d) ?(km|cm|mm|kg|min|m|g|h|cl|dl|l)\b", lambda x: f"{x.group(1)} {abr[x.group(2).lower()]}", t)
    t = t.replace("€", " euros ").replace("%", " pour cent ")
    t = re.sub(r"(\d)[ .](\d{3})\b", r"\1\2", t)               # 5 066 / 5.066
    # 10 000 et plus : toks() s'arrete a 10000 (parite toks.ts) -> lettres ici
    t = re.sub(r"\d{5,6}", lambda x: f" {grand_nombre_en_lettres(int(x.group()))} "
               if int(x.group()) > 10000 else x.group(), t)
    m = toks(t)
    # variantes d'ecriture sans incidence a l'oreille (pluriel muet compris ;
    # homophones vus aux refus du 04/12 : « une heure », « chaque part à 6 »,
    # « au rang », « de retenu », « milier »)
    eq = {"égal": "égale", "égales": "égale", "égaux": "égale", "divisée": "divisé",
          "divisés": "divisé", "part": "par", "kilogrammes": "kilos", "kilogramme": "kilo",
          "une": "un", "à": "a", "aux": "au", "retenu": "retenue", "retenus": "retenue",
          "retenues": "retenue", "milier": "millier", "miliers": "millier", "disaine": "dizaine"}
    m = [eq.get(x, x) for x in m]
    return [x[:-1] if len(x) > 3 and x.endswith("s") and x not in ("plus", "moins", "fois") else x for x in m]


def wer(r: list[str], h: list[str]) -> float:
    n, m = len(r), len(h)
    if n == 0:
        return 0.0 if m == 0 else 1.0
    d = list(range(m + 1))
    for i in range(1, n + 1):
        prev, d[0] = d[0], i
        for j in range(1, m + 1):
            tmp = d[j]
            d[j] = min(d[j] + 1, d[j - 1] + 1, prev + (r[i - 1] != h[j - 1]))
            prev = tmp
    return d[m] / n


_FEM = "|".join(sorted(NOMS_FEMININS, key=len, reverse=True))
# « une » ecrit dans l'attendu devant un nom feminin (05/12)
_RE_UNE_ATTENDU = re.compile(rf"\b(?:une) (?:{_FEM})\b", re.I)
# « un » ENTENDU (en lettres) devant un nom feminin : le defaut signale par Manu
# (« un centaine »). Un chiffre transcrit (« 1 centaine ») reste ambigu : accepte.
_RE_UN_ENTENDU = re.compile(rf"\b(?:un) (?:{_FEM})\b", re.I)


def masculin_entendu(attendu: str, entendu: str) -> int:
    """Nombre de « un + nom feminin » entendus la ou l'attendu dit « une »."""
    if not _RE_UNE_ATTENDU.search(attendu):
        return 0
    return len(_RE_UN_ENTENDU.findall(entendu))


def verdict(attendu: str, entendu: str) -> dict:
    a, h = normaliser(attendu), normaliser(entendu)
    w = wer(a, h)
    manque = {s: a.count(s) - h.count(s) for s in SIGNES if a.count(s) > h.count(s)}
    mal = masculin_entendu(attendu, entendu)
    if mal:
        manque["une"] = mal   # 05/12 : « une » doit etre entendu, pas « un »
    fin = a[-3:]
    complet = len(h) >= len(fin) and h[-len(fin):] == fin if fin else True
    return {"wer": round(w, 3), "signes_manquants": manque, "complet": complet,
            "ok": w <= 0.15 and not manque and complet}


def phrases(wav: Path, sr: int = 16000, seuil: float = 0.01, pause: float = 0.4,
            marge: float = 0.15) -> list:
    """Audio 16 kHz decoupe sur les silences >= pause (une etape par morceau)."""
    import numpy as np
    from faster_whisper.audio import decode_audio
    w = decode_audio(str(wav), sampling_rate=sr)
    idx = np.flatnonzero(np.abs(w) > seuil)
    if not len(idx):
        return []
    coupe = np.flatnonzero(np.diff(idx) > int(pause * sr))
    debuts = [idx[0]] + [idx[c + 1] for c in coupe]
    fins = [idx[c] for c in coupe] + [idx[-1]]
    m = int(marge * sr)
    return [w[max(d - m, 0):f + m] for d, f in zip(debuts, fins)]


def transcrire(model, audio) -> str:
    segs, _ = model.transcribe(audio, language="fr", beam_size=5, temperature=0.0,
                               condition_on_previous_text=False)
    return " ".join(s.text for s in segs).strip()


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--keys-file", required=True)
    ap.add_argument("--max", type=int, default=0, help="au plus N nouveaux clips (0 = tous)")
    ap.add_argument("--avis2", default=None, help="modele whisper du 2e avis (ex. medium)")
    ap.add_argument("--reverdict", action="store_true", help="recalcul sans audio")
    a = ap.parse_args()
    out = Path(a.out)
    man = json.loads((out / "manifest.json").read_text(encoding="utf-8"))
    keys = [l.strip() for l in Path(a.keys_file).read_text(encoding="utf-8").splitlines()
            if l.strip() and not l.lstrip().startswith("#")]
    rapport = out / "asr_parole_v2.json"
    if a.reverdict:
        res = json.loads(rapport.read_text(encoding="utf-8"))
        for k in keys:
            if k in res and "attendu" in res[k]:
                reverdict(res[k])
        _ecrire(rapport, res)
        print(f"REVERDICT : {sum(1 for k in keys if res.get(k, {}).get('ok'))}/{len(keys)} OK", flush=True)
        return 0
    from faster_whisper import WhisperModel
    import os
    # cublas absent sur manu-win : CPU int8. Modele local (KERSKOL_ASR_DIR).
    # cpu_threads : par defaut CTranslate2 n'occupait que ~1,5 coeur sur 24 (04/12)
    model = WhisperModel("small", device="cpu", compute_type="int8",
                         cpu_threads=int(os.environ.get("KERSKOL_ASR_THREADS", "8")),
                         download_root=os.environ.get("KERSKOL_ASR_DIR"))
    avis2 = None
    if a.avis2:
        dev = os.environ.get("KERSKOL_ASR_AVIS2_DEVICE", "cpu")
        avis2 = WhisperModel(a.avis2, device=dev, compute_type="float16" if dev == "cuda" else "int8",
                             cpu_threads=int(os.environ.get("KERSKOL_ASR_THREADS", "8")),
                             download_root=os.environ.get("KERSKOL_ASR_DIR"))
    res = json.loads(rapport.read_text(encoding="utf-8")) if rapport.exists() else {}
    nouveaux = 0
    for k in keys:
        cid = man["keys"].get(k)
        if not cid or cid not in man["clips"]:
            res[k] = {"absent": True, "ok": False}
            continue
        wav = out / man["voice"] / f"{cid}.wav"
        mtime = int(wav.stat().st_mtime) if wav.exists() else 0
        # deja controle (reprise) : meme cid ET meme fichier (un clip regenere
        # avec une autre graine garde son cid mais change de date -> recontrole)
        # (un refus d'avant la 2e lecture par phrases est recontrole)
        deja = res.get(k, {}).get("cid") == cid and res[k].get("mtime") == mtime \
            and (res[k].get("ok") or "entendu_phrases" in res[k])
        if deja and (res[k].get("ok") or avis2 is None or "entendu_avis2" in res[k]):
            continue
        if a.max and nouveaux >= a.max:
            break
        nouveaux += 1
        c = man["clips"][cid]
        attendu = c.get("spoken") or c["text"]
        if deja:   # refus deja lu par small : seul le 2e avis manque
            v = res[k]
        else:
            entendu = transcrire(model, str(wav))
            v = verdict(attendu, entendu)
            v.update({"cid": cid, "mtime": mtime, "attendu": attendu, "entendu": entendu, "mode": "bloc"})
            if not v["ok"]:
                ph = " ".join(transcrire(model, a) for a in phrases(wav))
                v2 = verdict(attendu, ph)
                v["entendu_phrases"] = ph
                if v2["ok"]:
                    v.update(v2); v["mode"] = "phrases"
                else:
                    v["phrases"] = v2
        if not v["ok"] and avis2 is not None:
            v["entendu_avis2"] = transcrire(avis2, str(wav))
            v3 = verdict(attendu, v["entendu_avis2"])
            v["avis2"] = v3
            if v3["ok"]:
                v["ok"] = True; v["mode"] = "avis2"
        res[k] = v
        print(f"[{'OK ' if v['ok'] else 'KO '}] {k} {v['mode']} wer={v['wer']} manque={v['signes_manquants']} "
              f"complet={v['complet']} | {v.get('entendu_phrases') or entendu}", flush=True)
        if nouveaux % 10 == 0:
            _ecrire(rapport, res)
    _ecrire(rapport, res)
    faits = [k for k in keys if res.get(k, {}).get("cid") == man["keys"].get(k) and "mtime" in res.get(k, {})
             and (res[k].get("ok") or "entendu_phrases" in res[k])]
    print(f"FIN ASR : {sum(1 for k in faits if res[k].get('ok'))}/{len(faits)} OK ; "
          f"controles {len(faits)}/{len(keys)} ; restants {len(keys) - len(faits)}", flush=True)
    return 0


def reverdict(v: dict) -> None:
    """Verdict recalcule (sans audio) sur les lectures stockees : bloc, phrases, avis2."""
    lectures = [("bloc", v.get("entendu")), ("phrases", v.get("entendu_phrases")),
                ("avis2", v.get("entendu_avis2"))]
    for mode, e in lectures:
        if e is None:
            continue
        r = verdict(v["attendu"], e)
        if mode == "bloc" or r["ok"]:
            v.update(r); v["mode"] = mode
        if r["ok"]:
            return
    v["ok"] = False


def _ecrire(path: Path, obj) -> None:
    import os
    tmp = path.with_name(path.name + ".partiel")
    tmp.write_text(json.dumps(obj, ensure_ascii=False, indent=1), encoding="utf-8")
    os.replace(tmp, path)


if __name__ == "__main__":
    raise SystemExit(main())
