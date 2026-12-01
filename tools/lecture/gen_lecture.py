# -*- coding: utf-8 -*-
"""Voix de LECTURE des textes de la Bibliotheque (manu-win, GPU).

Pour chaque extrait de tools/lecture/extraits.json qui n'a pas encore sa source
(lecture_src/<id>.wav) :
  1. decoupe en phrases (meme decoupage que les 8 textes du 26/10 ; une phrase
     tres longue est en plus coupee sur « ; » / « : » pour le moteur seulement) ;
  2. genere chaque phrase en C1_s33 (clone, methode B, ref habituelle), graine
     1234, langue French ; chiffres dits en lettres ;
  3. CONTROLE AUTOMATIQUE par phrase : Whisper small CPU (int8), langue detectee
     (accent : langue != fr ou proba < 0.5 => KO), WER sur toks() <= 0.25 OU
     ecart phonetique approche <= 12 % (homophones de l'ASR) ; une
     phrase KO est regeneree avec une autre graine (4321, 2025, 77, 9999, 31337) ;
  4. le texte n'est ASSEMBLE (lecture_src/<id>.wav) QUE si TOUTES ses phrases
     sont bonnes. Sinon il reste KO (jamais de lecture partielle).

Etat par texte : lecture_etat/<id>.json (phrases, graine retenue, WER, langue).
Reprenable : les phrases deja validees (lecture_phr/<id>/NNN.wav + .json) sont
reutilisees ; un texte deja assemble est saute.

Usage (manu-win, venv C:\\Audiobooks\\venv) :
    python -u gen_lecture.py [--ids c2-079,c2-080] [--wait-gpu]
"""
import argparse
import json
import os
import re
import sys
from pathlib import Path

K = Path(r"C:\kerskol-tts")
for p in (str(K), str(K / "pilot"), r"C:\Audiobooks", r"C:\Audiobooks\pipeline"):
    sys.path.insert(0, p)

EXTRAITS = K / "lecture" / "extraits.json"
OUT = K / "lecture_src"
PHR = K / "lecture_phr"
ETAT = K / "lecture_etat"
REF = r"C:\Audiobooks\references\ref_c1s33.json"
ASR_ROOT = str(K / "models_asr")
PY_ASR = r"C:\Audiobooks\venv_asr\Scripts\python.exe"
GAP_S = 0.22
SEEDS = (1234, 4321, 2025, 77, 9999, 31337)
SEUIL_WER = 0.25
SEUIL_FR = 0.5
COURTE = 4  # mots : en-deca, la phrase est fusionnee avec sa voisine
SEUIL_CER = 0.12  # ecart phonetique approche (homophones de l'ASR)
LONGUE = 250  # caracteres : au-dela, on coupe aussi sur ; et : (moteur seulement)


def log(m):
    print(f"[LEC] {m}", flush=True)


ROMAINS = {"I": "Un.", "II": "Deux.", "III": "Trois.", "IV": "Quatre.", "V": "Cinq."}


def phrases(corps):
    # Un paragraphe reduit a un chiffre romain (sections « I », « II » de Jules
    # Renard) est dit « Un. », « Deux. » (sinon lu « i » / « et »).
    corps = [ROMAINS.get(p.strip().rstrip("."), p) for p in corps]
    t = " ".join(corps)
    t = re.sub(r"[—–]", " ", t)  # tirets de dialogue
    t = re.sub(r"\s+", " ", t).strip()
    parts = [p.strip() for p in re.split(r"(?<=[.!?…])\s+", t) if p.strip()]
    res = []
    for p in parts:
        if len(p) <= LONGUE:
            res.append(p)
            continue
        morceaux = [m.strip() for m in re.split(r"(?<=[;:])\s+", p) if m.strip()]
        cur = ""
        for m in morceaux:  # regroupe les petits morceaux pour garder du liant
            if cur and len(cur) + 1 + len(m) > LONGUE:
                res.append(cur)
                cur = m
            else:
                cur = f"{cur} {m}".strip()
        if cur:
            res.append(cur)
    # Une phrase de moins de COURTE mots (« Elle. Chut ! ») est collee a la
    # suivante (ou a la precedente en fin de texte) : prosodie plus naturelle et
    # Whisper, sans contexte, confond les homophones (« Elle » -> « L »).
    nmots = lambda x: len(re.findall(r"\w+", x))
    fus = []
    for p in res:
        if fus and nmots(fus[-1]) < COURTE:
            fus[-1] = f"{fus[-1]} {p}"
        else:
            fus.append(p)
    if len(fus) > 1 and nmots(fus[-1]) < COURTE:
        fus[-2:] = [f"{fus[-2]} {fus[-1]}"]
    return fus


def a_dire(phrase):
    """Texte ENVOYE au moteur (jamais affiche) : chiffres en lettres, sans *."""
    from nettoyage import nettoyer
    from nombres_fr import nombre_en_lettres

    t = phrase.replace("*", " ")
    t = re.sub(r"\b1re\b", "première", t)
    t = re.sub(r"\b1er\b", "premier", t)
    t = re.sub(r"\d+", lambda m: nombre_en_lettres(int(m.group())), t)
    t = re.sub(r"(?<=\w) - (?=\w)", ", ", t)  # tiret de respiration -> pause
    return nettoyer(t)


def _edit(a, b):
    d = list(range(len(b) + 1))
    for i in range(1, len(a) + 1):
        prev = d[0]
        d[0] = i
        for j in range(1, len(b) + 1):
            tmp = d[j]
            d[j] = min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] != b[j - 1]))
            prev = tmp
    return d[len(b)]


def _phon_mot(m):
    """Forme sonore approchee d'un mot francais (sans accents) : finales muettes
    retirees, graphies equivalentes ramenees a une seule (homophones)."""
    for a, b in (("eaux", "o"), ("eau", "o"), ("aux", "o"), ("au", "o"), ("ph", "f"),
                 ("qu", "k"), ("ai", "e"), ("ei", "e"), ("y", "i"), ("oeu", "e"), ("eu", "e")):
        m = m.replace(a, b)
    m = re.sub(r"(.)\1+", r"\1", m)  # lettres doublees
    if len(m) > 3 and m.endswith("ent"):  # finale verbale muette (revent)
        m = m[:-3]
    m = re.sub(r"(?<=.)[sxtdp]+$", "", m)
    m = re.sub(r"(?<=.)(er|ez|et)$", "e", m)
    m = re.sub(r"(?<=.)e+$", "", m)
    m = re.sub(r"(?<=.)[sxtd]+$", "", m)
    return m.replace("h", "")


def cer(ref, hyp):
    """Ecart PHONETIQUE approche (lettres d'une forme sonore simplifiee, sans
    espaces) : tolere les homophones de l'ASR (« o Toi qui reves » -> « aux toits
    qui revent », « Elle. Chut ! » -> « L, chute »), pas un mot manquant ou faux."""
    import unicodedata

    from toks import toks

    def plier(t):
        t = unicodedata.normalize("NFD", " ".join(toks(t)))
        t = "".join(c for c in t if unicodedata.category(c) != "Mn")
        return "".join(_phon_mot(w) for w in t.split())

    r, h = plier(ref), plier(hyp)
    return _edit(r, h) / max(1, len(r))


def wer(ref, hyp):
    from toks import toks

    r, h = toks(ref), toks(hyp)
    n, m = len(r), len(h)
    if n == 0:
        return 0.0 if m == 0 else 1.0
    d = list(range(m + 1))
    for i in range(1, n + 1):
        prev = d[0]
        d[0] = i
        for j in range(1, m + 1):
            tmp = d[j]
            d[j] = min(d[j] + 1, d[j - 1] + 1, prev + (r[i - 1] != h[j - 1]))
            prev = tmp
    return d[m] / n


def asr_worker():
    """Tourne sous venv_asr : lit {wav, attendu} par ligne, repond le controle."""
    from faster_whisper import WhisperModel

    asr = WhisperModel("small", device="cpu", compute_type="int8", download_root=ASR_ROOT)
    print("PRET", flush=True)
    for ligne in sys.stdin:
        q = json.loads(ligne)
        segs, info = asr.transcribe(q["wav"], language=None, beam_size=5, temperature=0.0,
                                    condition_on_previous_text=False)
        hyp = " ".join(s.text for s in segs).strip()
        w = wer(q["attendu"], hyp)
        lang, lp = info.language, float(info.language_probability)
        # detection de langue peu fiable sur un clip tres court (<= 3 mots)
        langue_ok = (lang == "fr" and lp >= SEUIL_FR) or len(q["attendu"].split()) <= 3
        c = cer(q["attendu"], hyp)
        print(json.dumps({"ok": (w <= SEUIL_WER or c <= SEUIL_CER) and langue_ok,
                          "wer": round(w, 3), "cer": round(c, 3), "lang": lang,
                          "lang_prob": round(lp, 3), "entendu": hyp}, ensure_ascii=False),
              flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ids", default="")
    ap.add_argument("--wait-gpu", action="store_true")
    ap.add_argument("--asr-worker", action="store_true", help=argparse.SUPPRESS)
    a = ap.parse_args()
    if a.asr_worker:
        asr_worker()
        return 0

    import numpy as np
    import soundfile as sf

    for d in (OUT, PHR, ETAT):
        d.mkdir(parents=True, exist_ok=True)
    data = json.loads(EXTRAITS.read_text(encoding="utf-8"))
    if a.ids:
        voulu = [x.strip() for x in a.ids.split(",") if x.strip()]
        data = [e for e in data if e["id"] in voulu]
    todo = [e for e in data if not (OUT / f"{e['id']}.wav").exists()]
    log(f"{len(todo)} texte(s) a faire sur {len(data)}")
    if not todo:
        log("### LECTURE DONE ###")
        return 0

    if a.wait_gpu:
        from gpu_wait import wait_for_gpu

        if not wait_for_gpu(4800, log):
            return 2
    import subprocess

    import core
    from voix import VoixEngine

    # faster-whisper vit dans un AUTRE venv (venv_asr) : worker en sous-process.
    worker = subprocess.Popen([PY_ASR, "-u", __file__, "--asr-worker"], stdin=subprocess.PIPE,
                              stdout=subprocess.PIPE, text=True, encoding="utf-8")
    if worker.stdout.readline().strip() != "PRET":
        log("worker ASR indisponible")
        return 3
    eng = VoixEngine(ref_json=REF)
    sr = core.SR

    def controler(wavp, attendu):
        worker.stdin.write(json.dumps({"wav": str(wavp), "attendu": attendu}) + "\n")
        worker.stdin.flush()
        r = json.loads(worker.stdout.readline())
        return r["ok"], r["wer"], r["cer"], r["lang"], r["lang_prob"], r["entendu"]

    bilan = {"ok": [], "ko": []}
    for e in todo:
        eid = e["id"]
        ph = phrases(e["corps"])
        pdir = PHR / eid
        pdir.mkdir(exist_ok=True)
        log(f"{eid} : {len(ph)} phrases")
        rapport, tout_ok = [], True
        for i, s in enumerate(ph, 1):
            txt = a_dire(s)
            wavp, metap = pdir / f"{i:03d}.wav", pdir / f"{i:03d}.json"
            if metap.exists() and wavp.exists():
                meta = json.loads(metap.read_text(encoding="utf-8"))
                if meta.get("ok") and meta.get("texte") == txt:
                    rapport.append(meta)
                    continue
            essais, retenu = [], None
            for sd in SEEDS:
                w, wsr, cap, dur, pk, muet, emb = eng.generer_bloc(txt, "French", seed=sd)
                tmp = pdir / f".{i:03d}.essai.wav"
                sf.write(str(tmp), np.asarray(w, dtype=np.float32), sr, subtype="PCM_16")
                ok, wr, cr, lang, lp, hyp = controler(tmp, txt)
                ok = ok and not muet and not emb
                essai = {"seed": sd, "wer": wr, "cer": cr, "lang": lang, "lang_prob": lp, "muet": bool(muet),
                         "emballe": bool(emb), "duree_s": round(float(dur), 2), "entendu": hyp}
                essais.append(essai)
                log(f"  {eid} {i}/{len(ph)} seed={sd} wer={wr} cer={cr} {lang}:{lp} {'OK' if ok else 'KO'}")
                if ok:
                    os.replace(tmp, wavp)
                    retenu = essai
                    break
                tmp.unlink(missing_ok=True)
            meta = {"i": i, "affiche": s, "texte": txt, "ok": retenu is not None,
                    "retenu": retenu, "essais": essais}
            metap.write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
            rapport.append(meta)
            if retenu is None:
                tout_ok = False
                log(f"  {eid} phrase {i} KO apres {len(SEEDS)} graines : {txt[:70]}")
        etat = {"id": eid, "ok": tout_ok, "n_phrases": len(ph),
                "regen": sum(1 for r in rapport if r["ok"] and r["retenu"]["seed"] != SEEDS[0]),
                "phrases": rapport}
        (ETAT / f"{eid}.json").write_text(json.dumps(etat, ensure_ascii=False, indent=1),
                                          encoding="utf-8")
        if not tout_ok:
            bilan["ko"].append(eid)
            log(f"{eid} NON ASSEMBLE (phrase(s) KO)")
            continue
        gap = np.zeros(int(GAP_S * sr), dtype=np.float32)
        chunks = []
        for i in range(1, len(ph) + 1):
            w, wsr = sf.read(str(pdir / f"{i:03d}.wav"), dtype="float32")
            chunks += [w, gap]
        audio = np.concatenate(chunks)
        tmp = OUT / f".{eid}.partiel.wav"
        sf.write(str(tmp), audio, sr, subtype="PCM_16")
        os.replace(tmp, OUT / f"{eid}.wav")
        bilan["ok"].append(eid)
        log(f"{eid} ECRIT {len(audio) / sr:.1f}s")
    (K / "LECTURE2_BILAN.json").write_text(json.dumps(bilan, indent=1), encoding="utf-8")
    worker.stdin.close()
    worker.wait(timeout=60)
    log(f"### LECTURE DONE ### ok={len(bilan['ok'])} ko={bilan['ko']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
