#!/usr/bin/env python3
"""Detourage des 44 dessins d'un theme du village -> public/village/<theme>/*.webp.

Les images sources (fond creme uni + lisere blanc d'autocollant) vivent HORS du
depot (kerskol-kits/village-dessine/serieA). Ce script :
  1. lit choix.json (image retenue par batiment et par etape) ;
  2. retire tout ce qui est clair et relie au bord (fond creme, papier
     texture, lisere blanc d'origine) : le contour noir arrete le remplissage ;
     les miettes isolees sont ecartees ;
  3. redessine un lisere blanc REGULIER autour du dessin (meme epaisseur sur
     les 44 images, bord exterieur en blanc pur : aucun halo creme possible) ;
  4. recadre TOUTES les images avec le MEME cadre (meme echelle : l'etape 4
     reste visiblement plus grande que l'etape 1) et exporte en WebP 512 px ;
  5. met a jour src/domain/village/village-images.json (manifeste) : seule
     l'entree du theme traite est remplacee, les autres themes sont gardes.

Theme : identifiant de l'univers habille (docs/motivation.md, « Les univers ») :
village_breton (defaut, serie A), ile_tropicale, base_spatiale...

Usage : python3 scripts/village-detourage.py <dossier serie> [--theme <id>]
        [--label "<nom affiche>"] [--apercu <dossier>]
Necessite Pillow + numpy (pas de scipy).
"""
from __future__ import annotations

import json
import re
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ICI = Path(__file__).resolve().parent.parent
RACINE_IMAGES = ICI / "public" / "village"
THEME_PAR_DEFAUT = "village_breton"
MANIFESTE = ICI / "src" / "domain" / "village" / "village-images.json"

# Cle choix.json -> identifiant du batiment dans l'appli (noms de fichiers).
BATIMENTS = {
    "EPICERIE": "epicerie",
    "ECOLE": "ecole",
    "PHARE": "phare",
    "MAIRIE": "mairie",
    "MOULIN": "moulin",
    "CHATEAU": "chateau",
    "PORT": "port",
    "BIBLI": "bibliotheque",
    "KIOSQUE": "kiosque",
    "TOUR": "horloge",
    "POSTE": "poste",
}

# Pixel "clair et peu colore" = fond creme, papier texture OU lisere blanc.
CLAIR_MIN = 200  # plus petit canal
CLAIR_SAT = 45  # ecart max entre canaux
LISERE = 18  # epaisseur du lisere blanc redessine (px, image 1024)
TAILLE = 512
QUALITE = 82
PLAFOND = 40 * 1024  # octets par image


def nom_source(cle: str, choix: dict, etape: int) -> str:
    v = choix[cle]
    return v.get(f"e{etape}", f"{cle}_{v['serie']}_e{etape}")


def composantes(cand: np.ndarray) -> tuple[np.ndarray, int]:
    """Etiquetage 4-connexe (BFS), sans scipy."""
    h, w = cand.shape
    lab = np.zeros((h, w), dtype=np.int32)
    n = 0
    flat = cand.ravel()
    labf = lab.ravel()
    for start in np.flatnonzero(flat):
        if labf[start]:
            continue
        n += 1
        labf[start] = n
        q = deque([start])
        while q:
            i = q.popleft()
            y, x = divmod(i, w)
            for j, ok in ((i - 1, x > 0), (i + 1, x < w - 1), (i - w, y > 0), (i + w, y < h - 1)):
                if ok and flat[j] and not labf[j]:
                    labf[j] = n
                    q.append(j)
    return lab, n


def dilate_disque(m: np.ndarray, r: int) -> np.ndarray:
    """Dilatation par un disque de rayon r (decalages cumules, sans scipy)."""
    h, w = m.shape
    out = m.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if dx * dx + dy * dy > r * r or (dx == 0 and dy == 0):
                continue
            ys = slice(max(dy, 0), h + min(dy, 0))
            yd = slice(max(-dy, 0), h + min(-dy, 0))
            xs = slice(max(dx, 0), w + min(dx, 0))
            xd = slice(max(-dx, 0), w + min(-dx, 0))
            out[ys, xs] |= m[yd, xd]
    return out


def detoure(src: Path) -> np.ndarray:
    """Retire le fond ET le lisere d'origine (clairs, relies au bord), puis
    redessine un lisere blanc regulier autour du contour noir. Avantages : meme
    lisere sur les 44 images (y compris quand le fond est presque blanc ou
    texture), et aucun halo creme possible (le bord exterieur est du blanc pur)."""
    a = np.asarray(Image.open(src).convert("RGB")).astype(np.float32)
    mn = a.min(axis=2)
    sat = a.max(axis=2) - mn
    cand = (mn > CLAIR_MIN) & (sat < CLAIR_SAT)

    lab, n = composantes(cand)
    touche_bord = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])).tolist()) - {0}
    est_fond = np.isin(lab, list(touche_bord))
    # Les zones claires ENFERMEES par le contour (cadrans, auvents, murs creme)
    # font partie du dessin : on ne les touche pas (essai fait : les retirer
    # trouait les cadrans d'horloge et les hublots).
    dessin = ~est_fond
    # Miettes isolees (petites taches hors du dessin) : on ne garde que les
    # morceaux d'au moins 2 % du plus grand (le dessin principal).
    labd, nd = composantes(dessin)
    if nd > 1:
        aires_d = np.bincount(labd.ravel(), minlength=nd + 1)
        aires_d[0] = 0
        garde = np.flatnonzero(aires_d >= 0.02 * aires_d.max())
        dessin = np.isin(labd, garde)
    contour = dilate_disque(dessin, LISERE)
    rgb = np.where(dessin[..., None], a, 255.0)
    # Alpha antialiase : masque flou d'un pixel (le redimensionnement 1024 -> 512
    # ajoute encore un lissage par sur-echantillonnage).
    alpha = np.asarray(Image.fromarray((contour * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0))).astype(np.float32)
    return np.dstack([rgb, alpha]).astype(np.uint8)


def main() -> None:
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    serie = Path(sys.argv[1]).expanduser()
    apercu = Path(sys.argv[sys.argv.index("--apercu") + 1]) if "--apercu" in sys.argv else None
    theme = sys.argv[sys.argv.index("--theme") + 1] if "--theme" in sys.argv else THEME_PAR_DEFAUT
    if not re.fullmatch(r"[a-z][a-z0-9_]*", theme):
        sys.exit(f"theme invalide : {theme!r} (attendu : identifiant d'univers, ex. village_breton)")
    label = sys.argv[sys.argv.index("--label") + 1] if "--label" in sys.argv else None
    sortie = RACINE_IMAGES / theme
    choix = json.loads((serie / "choix.json").read_text())

    rgba: dict[str, np.ndarray] = {}
    for cle, bid in BATIMENTS.items():
        for e in range(1, 5):
            src = serie / "brut" / f"{nom_source(cle, choix, e)}.png"
            rgba[f"{bid}-{e}"] = detoure(src)
            print("detoure", src.name, file=sys.stderr)

    # Cadre commun (union des boites englobantes), carre, marge 2 %.
    ys, xs = [], []
    for img in rgba.values():
        m = img[..., 3] > 8
        yy, xx = np.nonzero(m)
        ys += [yy.min(), yy.max()]
        xs += [xx.min(), xx.max()]
    y0, y1, x0, x1 = min(ys), max(ys), min(xs), max(xs)
    cote = int(max(y1 - y0, x1 - x0) * 1.04)
    cy, cx = (y0 + y1) // 2, (x0 + x1) // 2
    boite = (cx - cote // 2, cy - cote // 2, cx - cote // 2 + cote, cy - cote // 2 + cote)
    print("cadre commun", boite, file=sys.stderr)

    sortie.mkdir(parents=True, exist_ok=True)
    fichiers = []
    total = 0
    for nom, img in rgba.items():
        im = Image.fromarray(img, "RGBA").crop(boite)
        im = im.convert("RGBa").resize((TAILLE, TAILLE), Image.LANCZOS).convert("RGBA")
        out = sortie / f"{nom}.webp"
        # Qualite 82, baissee par pas de 4 (min 66) si l'image depasse 40 Ko.
        q = QUALITE
        while True:
            im.save(out, "WEBP", quality=q, method=6, alpha_quality=90)
            taille = out.stat().st_size
            if taille <= PLAFOND or q <= 66:
                break
            q -= 4
        total += taille
        fichiers.append({"id": nom, "octets": taille})
        if apercu:
            apercu.mkdir(parents=True, exist_ok=True)
            im.save(apercu / f"{nom}.png")
    MANIFESTE.parent.mkdir(parents=True, exist_ok=True)
    manifeste = json.loads(MANIFESTE.read_text()) if MANIFESTE.exists() else {}
    themes = manifeste.get("themes", {})
    ancien = themes.get(theme, {})
    themes[theme] = {
        "label": label or ancien.get("label") or theme.replace("_", " ").capitalize(),
        "source": f"Qwen-Image (genere pour Kerskol), serie {serie.name}, detoure par scripts/village-detourage.py",
        "ids": [f["id"] for f in fichiers],
    }
    MANIFESTE.write_text(
        json.dumps(
            {
                "taille": TAILLE,
                "themeParDefaut": manifeste.get("themeParDefaut", THEME_PAR_DEFAUT),
                "themes": themes,
            },
            indent=2,
            ensure_ascii=False,
        )
        + "\n"
    )
    print(f"{len(fichiers)} images, total {total / 1024:.0f} Ko, max {max(f['octets'] for f in fichiers) / 1024:.1f} Ko", file=sys.stderr)


if __name__ == "__main__":
    main()
