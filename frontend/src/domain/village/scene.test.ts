import { describe, it, expect } from "vitest";
import { BATIMENTS } from "./batiments";
import {
  ancreBulle,
  boiteImage,
  cheminLisse,
  dansCadre,
  dansEllipse,
  distanceAuReseau,
  echelleEtape,
  lignesPancarte,
  rectPancarte,
  routesReliees,
  seChevauchent,
  zoneTactile,
  type Rect,
} from "./scene";
import { SCENES } from "./scenes";

const LIBELLE = new Map(BATIMENTS.map((b) => [b.id, b.libelle]));

describe.each(Object.values(SCENES))("scène du village, format $format", (scene) => {
  const u = scene.largeur / scene.largeurMinPx; // unites de scene par px CSS

  it("place les 11 bâtiments, chacun une seule fois", () => {
    const ids = scene.batiments.map((b) => b.id).sort();
    expect(ids).toEqual(BATIMENTS.map((b) => b.id).sort());
  });

  it("zones à toucher d'au moins 88 px, même à la plus petite largeur prévue", () => {
    for (const b of scene.batiments) {
      const z = zoneTactile(b, scene);
      expect(z.w / u, b.id).toBeGreaterThanOrEqual(88);
      expect(z.h / u, b.id).toBeGreaterThanOrEqual(88);
    }
  });

  it("chaque bulle s'ancre dans le cadre, à côté de son bâtiment", () => {
    for (const b of scene.batiments)
      for (const e of [1, 4]) {
        const a = ancreBulle(scene, b, e);
        expect(a.x, b.id).toBeGreaterThan(0);
        expect(a.x, b.id).toBeLessThan(scene.largeur);
        expect(a.y, b.id).toBeGreaterThan(0);
        expect(a.y, b.id).toBeLessThan(scene.hauteur);
        if (scene.format === "paysage") expect(Math.abs(a.x - b.x), b.id).toBeLessThan(0.4 * b.taille * 1.1);
      }
  });

  it("les maisons de décor ne cachent pas le cœur d'un bâtiment", () => {
    const conflits: string[] = [];
    for (const m of scene.decor.maisons) {
      const w = 100 * m.s * (scene.decor.trait / 3);
      const r: Rect = { x: m.x - w / 2, y: m.y - 0.7 * w, w, h: 0.7 * w };
      for (const b of scene.batiments) {
        // coeur du dessin : moitie centrale de l'image, au-dessus du pied
        const c: Rect = { x: b.x - b.taille * 0.25, y: b.y - b.taille * 0.6, w: b.taille * 0.5, h: b.taille * 0.6 };
        if (m.y > b.y && seChevauchent(r, c)) conflits.push(`maison ${m.x},${m.y} devant ${b.id}`);
      }
    }
    expect(conflits).toEqual([]);
  });

  it("zones à toucher et étiquettes des noms ne se recouvrent pas", () => {
    const zones: { id: string; quoi: string; r: Rect }[] = [];
    for (const b of scene.batiments) {
      zones.push({ id: b.id, quoi: "zone", r: zoneTactile(b, scene) });
      zones.push({ id: b.id, quoi: "pancarte", r: rectPancarte(scene, b, LIBELLE.get(b.id)!) });
    }
    const conflits: string[] = [];
    for (let i = 0; i < zones.length; i++)
      for (let j = i + 1; j < zones.length; j++) {
        const a = zones[i];
        const c = zones[j];
        if (a.id !== c.id && seChevauchent(a.r, c.r)) conflits.push(`${a.id}/${a.quoi} x ${c.id}/${c.quoi}`);
      }
    expect(conflits).toEqual([]);
  });

  it("rien hors cadre : images (étape 4 comprise), zones, pancartes, mascotte", () => {
    const hors: string[] = [];
    for (const b of scene.batiments) {
      for (const e of [1, 4]) if (!dansCadre(boiteImage(b, e), scene)) hors.push(`${b.id}-${e}`);
      if (!dansCadre(zoneTactile(b, scene), scene)) hors.push(`${b.id}/zone`);
      if (!dansCadre(rectPancarte(scene, b, LIBELLE.get(b.id)!), scene)) hors.push(`${b.id}/pancarte`);
    }
    const m = scene.mascotte;
    if (!dansCadre({ x: m.x - m.taille / 2, y: m.y - m.taille, w: m.taille, h: m.taille }, scene)) hors.push("mascotte");
    expect(hors).toEqual([]);
  });

  it("chaque bâtiment est au bout d'un chemin relié à la place (digue comprise)", () => {
    const reseau = { routes: [...scene.decor.routes, scene.decor.digue], place: scene.decor.place };
    expect(routesReliees(reseau).size).toBe(reseau.routes.length);
    for (const b of scene.batiments) {
      expect(distanceAuReseau(reseau, [b.x, b.y]), b.id).toBeLessThanOrEqual(0.12 * b.taille);
    }
  });

  it("la mascotte est sur la place", () => {
    expect(dansEllipse([scene.mascotte.x, scene.mascotte.y], scene.decor.place)).toBe(true);
  });

  it("profondeur : le château et le phare dominent, la poste et le kiosque sont plus petits", () => {
    const t = new Map(scene.batiments.map((b) => [b.id, b.taille]));
    const max = Math.max(...t.values());
    expect([t.get("chateau"), t.get("phare")]).toContain(max);
    for (const petit of ["poste", "kiosque"] as const) expect(t.get(petit)!).toBeLessThan(t.get("mairie")!);
  });
});

describe("géométrie de la scène", () => {
  it("l'étape 4 est plus grande que l'étape 1", () => {
    expect(echelleEtape(4)).toBeGreaterThan(echelleEtape(1));
    expect(echelleEtape(9)).toBe(echelleEtape(4));
  });

  it("pancarte : passage à la ligne des libellés longs", () => {
    expect(lignesPancarte("Questionner le monde")).toEqual(["Questionner", "le monde"]);
    expect(lignesPancarte("Maths")).toEqual(["Maths"]);
  });

  it("chemin lissé : commence au premier point et finit au dernier", () => {
    const d = cheminLisse([
      [0, 0],
      [10, 5],
      [20, 0],
    ]);
    expect(d.startsWith("M 0 0")).toBe(true);
    expect(d.endsWith("20 0")).toBe(true);
    expect(cheminLisse([[1, 2]])).toBe("M 1 2");
  });
});
