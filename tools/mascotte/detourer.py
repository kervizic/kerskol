#!/usr/bin/env python3
"""Detourage reproductible de la mascotte hermine (fond pastel -> transparent).

Usage :
    python3 tools/mascotte/detourer.py --src <dossier kawaii> --out frontend/public/img/mascotte

Principe (PIL + numpy uniquement, aucune retouche du dessin) :
  1. Le personnage est cerne d'un CONTOUR NOIR. On marque les pixels sombres
     (contour), on les dilate de 2 px pour boucher d'eventuels micro-trous, puis
     on remplit depuis les bords de l'image a travers tout ce qui n'est pas
     contour : c'est l'EXTERIEUR (fond + ombres colorees au sol, qui ne sont pas
     cernees). Le blanc du corps, enferme par le contour, n'est jamais atteint :
     il ne peut pas devenir transparent.
  2. Trous de fond ENCLOS (ex. entre un bras leve et la tete) : composantes
     interieures non sombres dont la couleur moyenne est celle du fond (et pas
     le blanc du pelage) -> retirees.
  3. Bord propre sans liseré : sur une bande de 3 px autour du personnage,
     alpha = 1 - luminance(pixel) / luminance(fond local), couleur ramenee au
     noir du contour (le pixel etait un melange contour/fond).
  4. Recadrage serre + marge, export WebP (qualite 88, alpha) et PNG de
     secours, en 2 tailles (cote max 512 et 256 px).

Le script n'ecrit QUE dans --out. Il imprime un controle par image (part de
pelage blanc devenue transparente, doit etre ~0).
"""
from __future__ import annotations

import argparse
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

# nom de sortie -> chemin relatif dans le dossier kawaii (fichiers VALIDES par Manu)
SOURCES = {
    **{f"hermine-{e}": f"expressions-v1/retenues/hermine-expr-{e}.png"
       for e in ["joie", "bravo", "surprise", "reflechit", "encourage", "rit",
                 "triste", "peur", "fachee", "fatiguee"]},
    "hermine-mange-gateau": "lora-test-v2/retenues/hermine-mange-gateau.png",
    "hermine-peint": "lora-test-v2/retenues/hermine-peint.png",
    "hermine-ballon-coucou": "lora-test-v2/retenues/hermine-ballon-coucou.png",
    "hermine-ballon-crayon": "lora-test-v2/retenues/hermine-ballon-crayon-main.png",
    "hermine-lecture": "hermine-lecture.png",
}

TAILLES = (512, 256)
SEUIL_SOMBRE = 110      # luminance < seuil = contour
DILATATION = 5          # taille du filtre max (5 -> rayon 2 px)
BANDE = 3               # largeur de la bande d'anti-crenelage (px)


def luminance(a: np.ndarray) -> np.ndarray:
    return 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]


def couleur_fond(a: np.ndarray) -> np.ndarray:
    h, w, _ = a.shape
    coins = np.concatenate([a[:8, :8].reshape(-1, 3), a[:8, w - 8:].reshape(-1, 3),
                            a[h - 8:, :8].reshape(-1, 3), a[h - 8:, w - 8:].reshape(-1, 3)])
    return np.median(coins, axis=0)


def remplir_depuis_bords(passable: np.ndarray) -> np.ndarray:
    """Pixels passables connectes (4-voisinage) a un bord de l'image."""
    h, w = passable.shape
    img = Image.fromarray(np.where(passable, 255, 0).astype(np.uint8), "L")
    # Cadre passable de 1 px autour : un seul remplissage suffit.
    cadre = Image.new("L", (w + 2, h + 2), 255)
    cadre.paste(img, (1, 1))
    ImageDraw.floodfill(cadre, (0, 0), 128, thresh=0)
    return np.asarray(cadre)[1:-1, 1:-1] == 128


def composantes(masque: np.ndarray) -> tuple[np.ndarray, int]:
    """Etiquetage 4-connexe via floodfill PIL (C) sur une image 'I'."""
    h, w = masque.shape
    lab = Image.fromarray(np.where(masque, -1, 0).astype(np.int32), "I")
    n = 0
    arr = np.asarray(lab).reshape(-1)
    for idx in np.flatnonzero(masque):
        if arr[idx] != -1:
            continue
        n += 1
        ImageDraw.floodfill(lab, (int(idx % w), int(idx // w)), n, thresh=0)
        arr = np.asarray(lab).reshape(-1)  # rafraichi apres chaque remplissage
    return arr.reshape(h, w), n


def flou_normalise(a: np.ndarray, poids: np.ndarray, rayon: int) -> np.ndarray:
    """Moyenne locale de `a` sur les seuls pixels de poids 1 (fond local)."""
    out = np.zeros_like(a, dtype=np.float64)
    wimg = Image.fromarray((poids * 255).astype(np.uint8), "L").filter(ImageFilter.BoxBlur(rayon))
    wv = np.asarray(wimg).astype(np.float64) / 255.0
    for c in range(3):
        ch = Image.fromarray((a[..., c] * poids).clip(0, 255).astype(np.uint8), "L").filter(ImageFilter.BoxBlur(rayon))
        out[..., c] = np.asarray(ch).astype(np.float64) / np.maximum(wv, 1e-3)
    return out


def detourer(chemin: str) -> tuple[Image.Image, dict]:
    a = np.asarray(Image.open(chemin).convert("RGB")).astype(np.float64)
    fond = couleur_fond(a)
    lum = luminance(a)
    sombre = lum < SEUIL_SOMBRE

    # 1. exterieur = rempli depuis les bords a travers le non-contour (dilate).
    sombre_d = np.asarray(Image.fromarray(sombre.astype(np.uint8) * 255, "L").filter(
        ImageFilter.MaxFilter(DILATATION))) > 0
    ext = remplir_depuis_bords(~sombre_d)
    # On rend au personnage la couronne de dilatation qui n'est pas du fond :
    # l'exterieur reel = ext elargi aux pixels non sombres voisins de ext.
    ext_d = np.asarray(Image.fromarray(ext.astype(np.uint8) * 255, "L").filter(
        ImageFilter.MaxFilter(DILATATION))) > 0
    blanc = (a.min(axis=2) > 238) & ((a.max(axis=2) - a.min(axis=2)) < 12)
    ext = ext | (ext_d & ~sombre & ~blanc)
    interieur = ~ext

    # 2. trous de fond enclos (composantes interieures non sombres couleur fond).
    d_fond = np.abs(a - fond).sum(axis=2)
    d_blanc = np.abs(a - 255).sum(axis=2)
    cand = interieur & ~sombre & (d_fond < 45) & (d_fond < d_blanc)
    lab, n = composantes(cand)
    trous = np.zeros_like(cand)
    for k in range(1, n + 1):
        m = lab == k
        s = int(m.sum())
        if s < 25:
            continue
        moy = a[m].mean(axis=0)
        if not (np.abs(moy - fond).sum() < 40 and np.abs(moy - fond).sum() < np.abs(moy - 255).sum()):
            continue
        # Un vrai trou de fond est CERNE par le contour noir ; une zone coloree
        # proche du fond (ex. joue rose sur fond lavande) est entouree de pelage.
        ys, xs = np.nonzero(m)
        y0, y1 = max(0, ys.min() - 6), min(m.shape[0], ys.max() + 7)
        x0, x1 = max(0, xs.min() - 6), min(m.shape[1], xs.max() + 7)
        sous = Image.fromarray(m[y0:y1, x0:x1].astype(np.uint8) * 255, "L")
        anneau = (np.asarray(sous.filter(ImageFilter.MaxFilter(9))) > 0) & ~m[y0:y1, x0:x1]
        anneau &= ~cand[y0:y1, x0:x1]
        part_sombre = float((anneau & sombre[y0:y1, x0:x1]).sum()) / max(1, int(anneau.sum()))
        if part_sombre >= 0.5:
            trous |= m
    # Bord des trous : comme pour l'exterieur, on y rattache la couronne non
    # sombre (melange contour/fond) pour qu'elle passe par l'anti-crenelage.
    trous_d = np.asarray(Image.fromarray(trous.astype(np.uint8) * 255, "L").filter(
        ImageFilter.MaxFilter(DILATATION))) > 0
    trous = trous | (trous_d & ~sombre & ~blanc)
    perso = interieur & ~trous

    alpha = perso.astype(np.float64)
    rgb = a.copy()

    # 3. bande d'anti-crenelage : pixels hors personnage proches du personnage.
    p_img = Image.fromarray(perso.astype(np.uint8) * 255, "L")
    proche = np.asarray(p_img.filter(ImageFilter.MaxFilter(2 * BANDE + 1))) > 0
    bande = proche & ~perso
    loin = ~np.asarray(p_img.filter(ImageFilter.MaxFilter(2 * (BANDE + 3) + 1))).astype(bool)
    fond_local = flou_normalise(a, loin.astype(np.float64), 8)
    lf = np.maximum(luminance(fond_local), 1.0)
    ab = np.clip(1.0 - lum / lf, 0.0, 1.0)
    ab[ab < 0.08] = 0.0
    alpha[bande] = ab[bande]
    rgb[bande] = 25.0  # le melange venait du contour noir

    # Bord interieur des trous de fond : meme traitement (deja inclus via bande).

    # Controle : pelage blanc (pixels blancs a l'interieur du contour) rendu transparent.
    blanc_int = blanc & interieur
    perte_blanc = float((blanc_int & (alpha < 0.5)).sum()) / max(1, int(blanc_int.sum()))

    rgba = np.dstack([rgb.clip(0, 255), (alpha * 255).clip(0, 255)]).astype(np.uint8)
    im = Image.fromarray(rgba, "RGBA")
    bbox = im.getbbox()
    if bbox:
        x0, y0, x1, y1 = bbox
        m = 12
        im = im.crop((max(0, x0 - m), max(0, y0 - m), min(im.width, x1 + m), min(im.height, y1 + m)))
    info = {"fond": [int(v) for v in fond], "trous_enclos": int(trous.sum()),
            "perte_pelage_blanc": round(perte_blanc, 5), "taille": im.size}
    return im, info


def exporter(im: Image.Image, nom: str, out: str) -> dict:
    poids = {}
    for t in TAILLES:
        c = im.copy()
        c.thumbnail((t, t), Image.LANCZOS)
        # Carre centre (mise en page previsible), bas aligne.
        carre = Image.new("RGBA", (t, t), (0, 0, 0, 0))
        carre.paste(c, ((t - c.width) // 2, t - c.height))
        base = os.path.join(out, f"{nom}-{t}")
        carre.save(base + ".webp", "WEBP", quality=88, method=6, exact=False)
        # PNG de secours (navigateurs sans WebP) : palette 256 couleurs avec
        # alpha, sans tramage (rendu identique a l'oeil, ~4x plus leger).
        carre.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(
            base + ".png", "PNG", optimize=True)
        poids[t] = (os.path.getsize(base + ".webp"), os.path.getsize(base + ".png"))
    return poids


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True, help="dossier kerskol-kits/images-ia-test/kawaii")
    ap.add_argument("--out", required=True)
    ap.add_argument("--seul", nargs="*", help="noms a (re)traiter")
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    rapport = {}
    for nom, rel in SOURCES.items():
        if args.seul and nom not in args.seul:
            continue
        chemin = os.path.join(args.src, rel)
        if not os.path.exists(chemin):
            print(f"MANQUANT : {rel}", file=sys.stderr)
            continue
        im, info = detourer(chemin)
        info["poids"] = exporter(im, nom, args.out)
        rapport[nom] = info
        print(nom, json.dumps(info))
    return 0


if __name__ == "__main__":
    sys.exit(main())
