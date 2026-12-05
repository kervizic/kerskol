#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Page d'ecoute des corrections de maths « pourquoi » (parole V2, 04-05/12).

Construit la liste des cartes puis appelle build_kit_a_revoir.py (AudioBooks),
sons lus PAR LIEN (KIT_PAR_LIEN=1, page legere) depuis <ecoute>/pourquoi_v2_<stamp>/ :
  1. pilotes prioritaires, dans l'ordre : × 10, × 100, tables 2 a 9, soustraction
     posee, addition posee, lire l'heure, division avec reste ;
  2. les autres pilotes (1 par style) ;
  3. « A verifier » : corriges le 05/12 (milliers en lettres / nouvelle graine),
     encore refuses (avec ce que l'ASR entend), « mille » saute dans des clips
     acceptes jusqu'ici (echantillon), repeches au rattrapage du 04/12 ;
  4. deja en prod, jamais ecoutes : nombres et « plusse » de la page SIGNES-V2.
Carte : texte de l'ecran, ce que la voix dit, nouveau son, ancien son de prod
s'il existe (aucune de ces corrections n'a de voix en prod a ce jour), verdict ASR.

Usage (Mac, racine du depot) :
  python3 tools/tts/page_ecoute_pourquoi_v2.py --ecoute <dir> --asr asr.json --manifest manifest.json
      --ko1 cles_ko_1er_passage.txt --refus cles_refusees.txt --regen cles_regen_0512.txt
      [--mille-saute cles.txt] [--signes-page kit_VOIX_C1s33_SIGNES-V2_...html]
"""
from __future__ import annotations

import argparse
import base64
import html
import json
import os
import re
import subprocess
import sys
from datetime import datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from catalogue import cle_texte, corrections_v2  # noqa: E402
from styles_corrections_v2 import style_de  # noqa: E402

PRIORITE = [r"^× 10$", r"^× 100$", r"^Tables? de \d", r"^Soustraction posée$", r"^Addition posée$",
            r"^Lire l'heure$", r"^Division avec reste$"]
WIN_SON = "manu-win:C:/kerskol-tts/sortie_corrections_v2/c1s33-v1/{cid}.mp3"
MAX_MILLE = 15
AVERIF = "3. À vérifier"


def lire_cles(p: Path | None) -> list[str]:
    if not p or not p.exists():
        return []
    return [l.strip() for l in p.read_text(encoding="utf-8").splitlines() if l.strip() and not l.startswith("#")]


def pilotes(p: Path) -> list[tuple[str, str]]:
    out, style = [], None
    for l in p.read_text(encoding="utf-8").splitlines():
        if l.startswith("#"):
            style = l[1:].strip()
        elif l.strip():
            out.append((style, l.strip()))
    return out


def prio(style: str) -> int:
    for i, rx in enumerate(PRIORITE):
        if re.search(rx, style or ""):
            return i
    return len(PRIORITE)


def verdict_asr(r: dict, repeche: bool) -> tuple[str, str]:
    """(verdict lisible, transcription la plus juste) d'une entree asr_parole_v2.json."""
    entendu = r.get("entendu_avis2") or r.get("entendu_phrases") or r.get("entendu", "?")
    if r.get("ok"):
        mode = {"phrases": " (2e lecture phrase par phrase)", "avis2": " (2e avis whisper medium)"}.get(r.get("mode"), "")
        return "ASR : OK" + mode + (" après nouvelle graine" if repeche else ""), r.get("entendu", "?")
    v = r.get("avis2") or r.get("phrases") or r
    d = f"ASR : REFUSÉ (écart {v.get('wer', '?')}"
    if v.get("signes_manquants"):
        d += ", mots non entendus : " + ", ".join(v["signes_manquants"])
    if not v.get("complet", True):
        d += ", fin différente"
    return d + ")", entendu


def sons_signes_v2(page: Path, dossier: Path) -> list[dict]:
    """Cartes N:* et C:* (deja en prod, jamais notees) de la page SIGNES-V2 : son extrait."""
    s = page.read_text(encoding="utf-8")
    groupes = {m.start(): html.unescape(m.group(1)) for m in re.finditer(r"<h2>(.*?)</h2>", s)}
    out = []
    for m in re.finditer(r'<section class="card" data-eid="((?:N|C):[^"]+)">(.*?)</section>', s, re.S):
        eid, c = m.groups()
        a = re.search(r'src="data:audio/[a-z0-9]+;base64,([A-Za-z0-9+/=]+)"', c)
        f = dossier / "deja_en_prod" / (eid.replace(":", "_") + ".mp3")
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_bytes(base64.b64decode(a.group(1)))
        g = groupes[max(k for k in groupes if k < m.start())].replace("4. Déjà en prod, pas encore écoutés : ", "")
        out.append({"eid": "PROD:" + eid, "group": "4. Déjà en prod, jamais écoutés : " + g,
                    "title": html.unescape(re.search(r"<h3>(.*?)</h3>", c, re.S).group(1)),
                    "sub": html.unescape(re.search(r'<p class="sub">(.*?)</p>', c, re.S).group(1)), "path": str(f)})
    return out


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--ecoute", required=True)
    ap.add_argument("--asr", required=True)
    ap.add_argument("--manifest", required=True, help="manifest.json de sortie_corrections_v2")
    ap.add_argument("--ko1", required=True, help="cles refusees au 1er passage ASR (04/12)")
    ap.add_argument("--refus", required=True, help="cles encore refusees")
    ap.add_argument("--regen", default=None, help="cles regenerees le 05/12")
    ap.add_argument("--mille-saute", default=None, help="cles acceptees ou un « mille » manque")
    ap.add_argument("--signes-page", default=None, help="page SIGNES-V2 (nombres et plusse deja en prod)")
    ap.add_argument("--prod-manifest", default=str(HERE.parent.parent / "frontend/public/voix/manifest.json"))
    ap.add_argument("--build", default=str(Path.home() / "Documents/Claude/AudioBooks/pipeline/build_kit_a_revoir.py"))
    ap.add_argument("--stamp", default=datetime.now().strftime("%Y%m%d-%H%M"))
    a = ap.parse_args()

    ecran = {cle_texte(e["texte"]): e["texte"] for e in corrections_v2()}
    man = json.loads(Path(a.manifest).read_text(encoding="utf-8"))
    prod = json.loads(Path(a.prod_manifest).read_text(encoding="utf-8"))
    asr = json.loads(Path(a.asr).read_text(encoding="utf-8"))
    ko1, refus = set(lire_cles(Path(a.ko1))), lire_cles(Path(a.refus))
    regen = lire_cles(Path(a.regen) if a.regen else None)
    mille = lire_cles(Path(a.mille_saute) if a.mille_saute else None)
    toutes = lire_cles(HERE / "data" / "cles_corrections_v2.txt")
    repeches = [k for k in toutes if k in ko1 and k not in set(refus) and k not in set(regen)]
    pil = pilotes(HERE / "data" / "cles_pilote_pourquoi_v2.txt")

    dossier = Path(a.ecoute) / f"pourquoi_v2_{a.stamp}"
    (dossier / "nouveau").mkdir(parents=True, exist_ok=True)
    items: list[dict] = []
    vus: set[str] = set()
    avant: dict[str, str] = {}   # chemin local -> source scp de l'ancien son de prod (s'il existe)

    def carte(k: str, groupe: str, style: str, eid: str = "PQ") -> None:
        if (eid, k) in vus:
            return
        vus.add((eid, k))
        cid = man["keys"][k]
        c = man["clips"][cid]
        verdict, entendu = verdict_asr(asr.get(k, {}), k in ko1)
        sub = f"Style : {style} · {verdict} · L'ordinateur a compris : « {entendu} »"
        it = {"eid": f"{eid}:{k}", "group": groupe, "title": ecran.get(k, c["text"]), "sub": sub,
              "path": str(dossier / "nouveau" / f"{cid}.mp3"), "parle": c.get("spoken") or c["text"]}
        pcid = prod.get("keys", {}).get(k)
        if pcid:
            f = HERE.parent.parent / "audio" / prod.get("voice", "") / f"{pcid}.mp3"
            if f.exists():
                it["path_avant"] = str(f)
        items.append(it)

    pr = sorted((p for p in pil if prio(p[0]) < len(PRIORITE)), key=lambda p: prio(p[0]))
    for s_, k in pr:
        carte(k, "1. Priorité : × 10 / × 100, tables, posées, heure, division avec reste", s_)
    for s_, k in pil:
        if prio(s_) == len(PRIORITE):
            carte(k, "2. Les autres styles (1 correction par style)", s_)
    reste_refus = [k for k in refus if k not in set(regen)]
    for k in regen:
        carte(k, f"{AVERIF} : corrigés le 05/12 (milliers dits en lettres, ou nouvelle graine)",
              style_de(ecran.get(k, "")), "REGEN")
    for k in sorted(reste_refus, key=lambda k: style_de(ecran.get(k, ""))):
        carte(k, f"{AVERIF} : encore refusés par l'ASR", style_de(ecran.get(k, "")), "REFUS")
    for k in mille[:MAX_MILLE]:
        carte(k, f"{AVERIF} : « mille » peut-être sauté (accepté jusqu'ici) : {min(len(mille), MAX_MILLE)} sur {len(mille)}",
              style_de(ecran.get(k, "")), "MILLE")
    for k in repeches:
        carte(k, f"{AVERIF} : repêchés au rattrapage du 04/12 ({len(repeches)})", style_de(ecran.get(k, "")), "REPECHE")
    if a.signes_page:
        items.extend(sons_signes_v2(Path(a.signes_page), dossier))

    cids = sorted({Path(it["path"]).stem for it in items if "/nouveau/" in it["path"] and not Path(it["path"]).exists()})
    for i in range(0, len(cids), 60):
        srcs = [WIN_SON.format(cid=c) for c in cids[i:i + 60]]
        subprocess.run(["scp", "-q", "-o", "BatchMode=yes", *srcs, str(dossier / "nouveau") + "/"], check=True)
    liste = dossier / "items_page.json"
    liste.write_text(json.dumps(items, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(items)} cartes ({len(pr)} prioritaires, {len(regen)} corriges, {len(reste_refus)} refuses, "
          f"{min(len(mille), MAX_MILLE)}/{len(mille)} mille, {len(repeches)} repeches)")
    env = dict(os.environ, KIT_PAR_LIEN="1")
    return subprocess.run([sys.executable, a.build, a.ecoute, a.stamp, str(liste), "POURQUOI-V2",
                           "Corrections de maths « pourquoi » - nouvelle voix"], env=env).returncode


if __name__ == "__main__":
    raise SystemExit(main())
