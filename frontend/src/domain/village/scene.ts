// La SCENE du village : les 11 batiments poses dans un vrai paysage (mer,
// riviere, collines, place, rues), vu de trois quarts en legere plongee.
// Logique PURE (testable sans rendu) : types des emplacements, geometrie des
// zones a toucher et des pancartes, lissage des chemins, controles.
//
// Un FORMAT = une composition complete (positions + decor), decrite par des
// donnees dans domain/village/scenes/<format>.ts. Le decor est dessine par
// components/village/DecorVillage.tsx a partir de ces donnees : refaire le
// decor pour un autre theme = changer les donnees et/ou le dessinateur.
//
// Unites : celles du viewBox de la scene (largeur x hauteur). Un batiment est
// repere par son PIED (centre du socle d'herbe de son dessin) et sa TAILLE
// (cote de l'image carree, a l'etape 1 a 3 ; l'etape 4 est un peu plus grande).

import type { BatimentId } from "./batiments";

export type FormatScene = "paysage" | "hauteur";

export type Pt = readonly [number, number];

export interface Ellipse {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface EmplacementBatiment {
  id: BatimentId;
  /** Pied du batiment (centre du socle). */
  x: number;
  y: number;
  /** Cote de l'image (unites de scene). */
  taille: number;
  /** Decalage de la pancarte par rapport au pied (haut-centre de la pancarte). */
  pancarte: { dx: number; dy: number };
}

export interface DecorScene {
  /** Epaisseur des contours (unites de scene). */
  trait: number;
  /** Largeur des routes. */
  largeurRoute: number;
  /** Hauteur de la bande de ciel en haut de la scene. */
  ciel: number;
  /** Lointains : collines bleutees au bord du ciel (chemins SVG). */
  lointains: string[];
  /** Collines / buttes (chemins SVG fermes), du fond vers l'avant. */
  collines: { d: string; teinte?: string }[];
  /** La mer (chemin SVG ferme) et la plage qui la borde. */
  mer: string;
  plage: string;
  /** Rochers / ilots dans la mer. */
  ilots: Ellipse[];
  riviere: { points: Pt[]; largeur: number };
  ponts: { x: number; y: number; angle: number; longueur: number; largeur: number }[];
  /** Routes et chemins (lignes brisees, lissees au dessin). */
  routes: Pt[][];
  /** Digue de pierre (ligne brisee) et ponton de bois. */
  digue: Pt[];
  ponton: { x: number; y: number; longueur: number; angle: number };
  place: Ellipse;
  /** Cour de l'ecole (polygone) et parc du kiosque. */
  cour: Pt[];
  parc: Ellipse;
  champs: { points: Pt[]; teinte: string }[];
  arbres: { x: number; y: number; s: number; v?: number }[];
  haies: Pt[][];
  fleurs: { x: number; y: number; c: string }[];
  barrieres: Pt[][];
  bancs: { x: number; y: number; s: number }[];
  lampadaires: { x: number; y: number; s: number }[];
  barques: { x: number; y: number; s: number; sens?: 1 | -1 }[];
  mouettes: { x: number; y: number; s: number }[];
  nuages: { x: number; y: number; s: number }[];
  rochers: { x: number; y: number; s: number }[];
}

export interface SceneVillage {
  format: FormatScene;
  largeur: number;
  hauteur: number;
  /** Largeur d'affichage minimale prevue (px CSS) : sert aux controles. */
  largeurMinPx: number;
  batiments: EmplacementBatiment[];
  mascotte: { x: number; y: number; taille: number };
  decor: DecorScene;
}

// --------------------------------------------------------------------------
// Geometrie d'un batiment.

/** Position verticale du pied dans l'image (fraction du cote, depuis le haut). */
export const ANCRE_PIED = 0.86;

/** Agrandissement selon l'etape : l'etape 4 « magnifique » est plus grande. */
export const ECHELLE_ETAPE = [1, 0.92, 0.95, 0.98, 1.07] as const;

export function echelleEtape(etape: number): number {
  const e = Math.min(4, Math.max(1, Math.round(etape)));
  return ECHELLE_ETAPE[e];
}

/** Boite de l'image d'un batiment a une etape donnee. */
export function boiteImage(b: EmplacementBatiment, etape: number): Rect {
  const s = b.taille * echelleEtape(etape);
  return { x: b.x - s / 2, y: b.y - ANCRE_PIED * s, w: s, h: s };
}

/** Cote minimal d'une zone a toucher (px CSS) a la plus petite largeur prevue. */
export const ZONE_MIN_PX = 92;

/**
 * Zone a toucher : le coeur du dessin (independante de l'etape), jamais moins
 * de ZONE_MIN_PX de large ni de haut a la plus petite largeur prevue du format.
 */
export function zoneTactile(b: EmplacementBatiment, scene: Pick<SceneVillage, "largeur" | "largeurMinPx">): Rect {
  const s = b.taille;
  const min = (ZONE_MIN_PX * scene.largeur) / scene.largeurMinPx;
  const w = Math.max(0.62 * s, min);
  const h = Math.max(0.8 * s, min);
  return { x: b.x - w / 2, y: b.y + 0.06 * s - h, w, h };
}

// Pancarte : estimation de sa taille (px CSS) pour les controles. Police de
// 16 px minimum, gras arrondi (~0,6 em par caractere), au plus ~12 caracteres
// par ligne (au-dela, le texte passe a la ligne), 4 points d'etape dessous.
export const PANCARTE_POLICE_PX = 16;
const CAR_PAR_LIGNE = 12;

export function lignesPancarte(libelle: string): string[] {
  const lignes: string[] = [];
  for (const mot of libelle.split(" ")) {
    const der = lignes[lignes.length - 1];
    if (der !== undefined && der.length + 1 + mot.length <= CAR_PAR_LIGNE) lignes[lignes.length - 1] = `${der} ${mot}`;
    else lignes.push(mot);
  }
  return lignes;
}

export function taillePancartePx(libelle: string, fermee = false): { w: number; h: number } {
  const lignes = lignesPancarte(libelle);
  const car = Math.max(...lignes.map((l) => l.length)) + (fermee ? 1.6 : 0);
  const f = PANCARTE_POLICE_PX;
  // planche (texte + points + marges) puis les piquets (10 px)
  return { w: car * 0.6 * f + 22, h: lignes.length * 1.15 * f + 12 + 14 + 10 };
}

/** Rectangle de la pancarte (unites de scene) pour une largeur d'affichage donnee. */
export function rectPancarte(scene: SceneVillage, b: EmplacementBatiment, libelle: string, largeurPx = scene.largeurMinPx): Rect {
  const u = scene.largeur / largeurPx; // unites de scene par px CSS
  const { w, h } = taillePancartePx(libelle, true);
  const cx = b.x + b.pancarte.dx;
  return { x: cx - (w * u) / 2, y: b.y + b.pancarte.dy, w: w * u, h: h * u };
}

export function seChevauchent(a: Rect, b: Rect, marge = 0): boolean {
  return a.x < b.x + b.w + marge && b.x < a.x + a.w + marge && a.y < b.y + b.h + marge && b.y < a.y + a.h + marge;
}

export function dansCadre(r: Rect, scene: Pick<SceneVillage, "largeur" | "hauteur">): boolean {
  return r.x >= 0 && r.y >= 0 && r.x + r.w <= scene.largeur && r.y + r.h <= scene.hauteur;
}

// --------------------------------------------------------------------------
// Chemins : lissage d'une ligne brisee (Catmull-Rom -> courbes de Bezier).

export function cheminLisse(points: readonly Pt[], ferme = false): string {
  if (points.length === 0) return "";
  const f = (n: number) => Math.round(n * 10) / 10;
  if (points.length === 1) return `M ${f(points[0][0])} ${f(points[0][1])}`;
  const n = points.length;
  const p = (i: number): Pt => (ferme ? points[(i + n) % n] : points[Math.min(n - 1, Math.max(0, i))]);
  let d = `M ${f(points[0][0])} ${f(points[0][1])}`;
  const fin = ferme ? n : n - 1;
  for (let i = 0; i < fin; i++) {
    const p0 = p(i - 1);
    const p1 = p(i);
    const p2 = p(i + 1);
    const p3 = p(i + 2);
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return ferme ? `${d} Z` : d;
}

/** Distance d'un point a une ligne brisee. */
export function distanceLigne(p: Pt, ligne: readonly Pt[]): number {
  let best = Infinity;
  for (let i = 0; i < ligne.length; i++) {
    const a = ligne[i];
    const b = ligne[Math.min(i + 1, ligne.length - 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l2 = dx * dx + dy * dy;
    const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
    best = Math.min(best, Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy)));
  }
  return best;
}

export function dansEllipse(p: Pt, e: Ellipse, marge = 1): boolean {
  return ((p[0] - e.cx) / e.rx) ** 2 + ((p[1] - e.cy) / e.ry) ** 2 <= marge * marge;
}

/**
 * Reseau des routes : indices des routes reliees a la place (directement ou
 * de proche en proche). Deux routes sont reliees si l'une passe a moins de
 * `tolerance` d'un point de l'autre.
 */
export function routesReliees(decor: Pick<DecorScene, "routes" | "place">, tolerance = 12): Set<number> {
  const { routes, place } = decor;
  const reliees = new Set<number>();
  const file: number[] = [];
  routes.forEach((r, i) => {
    if (r.some((p) => dansEllipse(p, place, 1.05))) {
      reliees.add(i);
      file.push(i);
    }
  });
  while (file.length) {
    const i = file.shift()!;
    routes.forEach((r, j) => {
      if (reliees.has(j)) return;
      const touche = r.some((p) => distanceLigne(p, routes[i]) <= tolerance) || routes[i].some((p) => distanceLigne(p, r) <= tolerance);
      if (touche) {
        reliees.add(j);
        file.push(j);
      }
    });
  }
  return reliees;
}

/** Distance du pied d'un batiment a la route la plus proche reliee a la place. */
export function distanceAuReseau(decor: Pick<DecorScene, "routes" | "place">, p: Pt): number {
  const reliees = routesReliees(decor);
  let best = Infinity;
  decor.routes.forEach((r, i) => {
    if (reliees.has(i)) best = Math.min(best, distanceLigne(p, r));
  });
  return best;
}
