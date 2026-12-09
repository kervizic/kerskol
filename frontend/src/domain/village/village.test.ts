import { describe, it, expect } from "vitest";
import { readdirSync, statSync } from "node:fs";
import { resolve } from "node:path";
import type { Competence, Progression } from "../../lib/types";
import {
  BATIMENTS,
  cibleBatiment,
  imageBatiment,
  imageBatimentSol,
  imagesDuTheme,
  IMAGES_PRESENTES,
  NB_ETAPES,
  texteAlternatif,
  THEME_VILLAGE_COURANT,
  THEMES_VILLAGE,
} from "./batiments";
import { UNIVERS } from "../univers";
import manifeste from "./village-images.json";
import {
  etapeBatiment,
  etapeDictee,
  etapeMatiere,
  etapeUsage,
  maitriseMatiere,
  manqueBatiment,
  phraseProchaineEtape,
  type DonneesVillage,
} from "./etapes";
import { ecrireMemoire, fusionnerEtapes, lireMemoire } from "./memoire";
import { donneesDemoVillage } from "./demoVillage";

const def = (id: string) => BATIMENTS.find((b) => b.id === id)!;

function comp(code: string, matiere: string, extra: Partial<Competence> = {}): Competence {
  return { code, matiere, domaine: "d", libelle: code, ordre: 0, nb_niveaux: 4, actif: true, ...extra };
}
function prog(competence: string, niveau_max_atteint: number): Progression {
  return { profil_id: "p", competence, niveau: niveau_max_atteint, niveau_max_atteint, placement_termine: true };
}

// 10 competences de francais a 4 niveaux = 40 niveaux.
const FR10 = Array.from({ length: 10 }, (_, i) => comp(`FR.${i}`, "FR"));
function progFR(points: number): Progression[] {
  const out: Progression[] = [];
  for (let i = 0; points > 0; i++) {
    const n = Math.min(4, points);
    out.push(prog(`FR.${i}`, n));
    points -= n;
  }
  return out;
}

const VIDE: DonneesVillage = {
  classe: "CE2",
  competences: FR10,
  progressions: [],
  histoiresLues: 0,
  parties: 0,
  defis: 0,
  dictee: { faites: 0, notionsReussies: 0, notions: 6 },
};

describe("village dessiné : étape d'une matière", () => {
  it("compte les niveaux gagnés sur les compétences de la classe", () => {
    const comps = [...FR10, comp("FR.CM1", "FR", { classe_min: "CM1" }), comp("MA.0", "MA")];
    const m = maitriseMatiere("FR", comps, [prog("FR.0", 3), prog("FR.CM1", 4), prog("MA.0", 4)], "CE2");
    expect(m).toEqual({ points: 3, total: 40 });
  });

  it("seuils : 10 % -> 2, 35 % -> 3, 70 % -> 4", () => {
    expect(etapeMatiere({ points: 0, total: 40 }, "x").etape).toBe(1);
    expect(etapeMatiere({ points: 3, total: 40 }, "x").etape).toBe(1);
    expect(etapeMatiere({ points: 4, total: 40 }, "x").etape).toBe(2);
    expect(etapeMatiere({ points: 14, total: 40 }, "x").etape).toBe(3);
    expect(etapeMatiere({ points: 27, total: 40 }, "x").etape).toBe(3);
    expect(etapeMatiere({ points: 28, total: 40 }, "x").etape).toBe(4);
    expect(etapeMatiere({ points: 40, total: 40 }, "x").manque).toBeNull();
  });

  it("dit combien de niveaux il manque, simplement", () => {
    const e = etapeBatiment(def("ecole"), { ...VIDE, progressions: progFR(10) })!;
    expect(e.etape).toBe(2);
    expect(e.manque).toEqual({ quoi: "niveaux", combien: 4, matiere: "en français" });
    expect(phraseProchaineEtape(def("ecole"), 2, e.manque)).toBe("Gagne encore 4 niveaux en français et l'école va grandir !");
    expect(phraseProchaineEtape(def("ecole"), 4, null)).toBe("L'école est magnifique ! Tu l'as construite jusqu'au bout.");
    expect(phraseProchaineEtape(def("phare"), 4, null)).toBe("Le phare est magnifique ! Tu l'as construit jusqu'au bout.");
  });

  it("une sous-matière coupée par le parent ne compte pas", () => {
    const comps = [comp("FR.a", "FR", { domaine: "a" }), comp("FR.b", "FR", { domaine: "b" })];
    expect(maitriseMatiere("FR", comps, [prog("FR.a", 4)], "CE2", ["a"])).toEqual({ points: 4, total: 4 });
    // Filtre qui viderait tout : on garde la matiere entiere.
    expect(maitriseMatiere("FR", comps, [], "CE2", ["zzz"]).total).toBe(8);
  });

  it("référentiel ou progression inconnus -> pas d'étape calculée (on garde la mémoire)", () => {
    expect(etapeBatiment(def("ecole"), { ...VIDE, competences: null })).toBeNull();
    expect(etapeBatiment(def("chateau"), VIDE)).toBeNull(); // aucune compétence HIST connue
  });
});

describe("village dessiné : étape selon l'usage", () => {
  it("bibliothèque, maison des jeux, défi chrono", () => {
    expect([0, 1, 2, 6, 15].map((n) => etapeUsage("lecture", n).etape)).toEqual([1, 1, 2, 3, 4]);
    expect([4, 5, 20, 50].map((n) => etapeUsage("jeux", n).etape)).toEqual([1, 2, 3, 4]);
    expect([2, 3, 10, 25].map((n) => etapeUsage("defi", n).etape)).toEqual([1, 2, 3, 4]);
    expect(phraseProchaineEtape(def("bibliotheque"), 1, etapeUsage("lecture", 1).manque)).toBe(
      "Lis encore 1 histoire et la bibliothèque va grandir !",
    );
    expect(phraseProchaineEtape(def("horloge"), 2, etapeUsage("defi", 4).manque)).toBe(
      "Fais encore 6 défis chrono et la tour de l'horloge va grandir !",
    );
  });

  it("dictée : 3 puis 10 dictées, puis la moitié des règles réussies", () => {
    expect(etapeDictee({ faites: 2, notionsReussies: 0, notions: 6 }).etape).toBe(1);
    expect(etapeDictee({ faites: 3, notionsReussies: 0, notions: 6 }).etape).toBe(2);
    const e3 = etapeDictee({ faites: 10, notionsReussies: 2, notions: 6 });
    expect(e3.etape).toBe(3);
    expect(e3.manque).toEqual({ quoi: "notions", combien: 1 });
    expect(etapeDictee({ faites: 10, notionsReussies: 3, notions: 6 }).etape).toBe(4);
  });

  it("donnée d'usage inconnue -> pas d'étape calculée", () => {
    expect(etapeBatiment(def("kiosque"), { ...VIDE, parties: null })).toBeNull();
    expect(etapeBatiment(def("poste"), { ...VIDE, dictee: null })).toBeNull();
  });

  it("le manque se calcule depuis l'étape AFFICHÉE (gardée plus haute)", () => {
    // 1 partie (calculée : étape 1) mais étape 3 gardée -> manque vers l'étape 4.
    expect(manqueBatiment(def("kiosque"), { ...VIDE, parties: 1 }, 3)).toEqual({ quoi: "parties", combien: 49 });
    expect(manqueBatiment(def("kiosque"), { ...VIDE, parties: 1 }, 4)).toBeNull();
  });
});

describe("village dessiné : l'étape ne redescend jamais", () => {
  it("garde la plus haute étape et ne fête que les vrais passages", () => {
    const f = fusionnerEtapes({ ecole: 3, epicerie: 2 }, { ecole: 1, epicerie: 3, phare: 2 });
    expect(f.etapes.ecole).toBe(3); // ne redescend pas
    expect(f.etapes.epicerie).toBe(3);
    expect(f.etapes.phare).toBe(2);
    expect(f.memoire).toMatchObject({ ecole: 3, epicerie: 3, phare: 2 });
    // Fête : épicerie seulement (le phare n'avait pas encore de mémoire).
    expect(f.passages).toEqual([{ id: "epicerie", de: 2, vers: 3 }]);
  });

  it("première visite : on mémorise sans fête ; étape inconnue : on garde la mémoire", () => {
    expect(fusionnerEtapes(null, { ecole: 4, kiosque: 2 }).passages).toEqual([]);
    const f = fusionnerEtapes({ moulin: 3 }, { moulin: null });
    expect(f.etapes.moulin).toBe(3);
    expect(f.passages).toEqual([]);
  });

  it("une fête n'est jouée qu'une fois (la mémoire est à jour après le passage)", () => {
    const store = new Map<string, string>();
    const s = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
    ecrireMemoire("p1", { ecole: 2 }, s);
    const f1 = fusionnerEtapes(lireMemoire("p1", s), { ecole: 3 });
    expect(f1.passages).toHaveLength(1);
    ecrireMemoire("p1", f1.memoire, s);
    const f2 = fusionnerEtapes(lireMemoire("p1", s), { ecole: 3 });
    expect(f2.passages).toEqual([]);
    // Valeurs abîmées ignorées, bornées à 4.
    store.set("kerskol_village_p2", '{"etapes":{"ecole":9,"phare":"x"}}');
    expect(lireMemoire("p2", s)).toEqual({ ecole: 4 });
    store.set("kerskol_village_p3", "pas du json");
    expect(lireMemoire("p3", s)).toBeNull();
  });
});

describe("village dessiné : images et thèmes", () => {
  const racine = resolve(__dirname, "../../../public/village");
  const attendus = BATIMENTS.flatMap((b) => Array.from({ length: NB_ETAPES }, (_, i) => `${b.id}-${i + 1}`));
  const m = manifeste as { themeParDefaut: string; themes: Record<string, { label: string; ids: string[] }> };

  it("un seul thème pour l'instant : village_breton (univers par défaut), thème courant", () => {
    expect(THEMES_VILLAGE.map((t) => t.id)).toEqual(["village_breton"]);
    expect(THEME_VILLAGE_COURANT).toBe("village_breton");
    expect(Object.keys(m.themes)).toContain(m.themeParDefaut);
  });

  it("chaque thème = un univers connu, 44 images = manifeste (11 bâtiments × 4 étapes), ≤ 40 Ko chacune", () => {
    expect(attendus).toHaveLength(44);
    // Pas d'image orpheline a la racine (toutes rangees sous un theme).
    expect(readdirSync(racine).filter((f) => f.endsWith(".webp"))).toEqual([]);
    expect(readdirSync(racine).sort()).toEqual(Object.keys(m.themes).sort());
    for (const t of THEMES_VILLAGE) {
      expect(Object.keys(UNIVERS)).toContain(t.id);
      const dossier = resolve(racine, t.id);
      const fichiers = readdirSync(dossier).filter((f) => f.endsWith(".webp")).map((f) => f.replace(/\.webp$/, ""));
      expect([...fichiers].sort()).toEqual([...attendus].sort());
      expect([...t.ids].sort()).toEqual([...attendus].sort());
      for (const f of fichiers) expect(statSync(resolve(dossier, `${f}.webp`)).size).toBeLessThanOrEqual(40 * 1024);
    }
  });

  it("chemin de l'image (sous le thème), repli si absente, texte alternatif", () => {
    expect(imageBatiment("ecole", 2)).toBe("/village/village_breton/ecole-2.webp");
    expect(imageBatiment("ecole", 2, imagesDuTheme("ile_tropicale"), "ile_tropicale")).toBeNull();
    expect(imageBatiment("ecole", 2, new Set(["ecole-2"]), "ile_tropicale")).toBe("/village/ile_tropicale/ecole-2.webp");
    expect(imageBatiment("ecole", 2, new Set())).toBeNull();
    // Variante au sol (scene) ; repli sur l'image normale si elle manque.
    expect(imageBatimentSol("ecole", 2, new Set(["ecole-2"]))).toBe("/village/village_breton/sol/ecole-2.webp");
    expect(imageBatimentSol("ecole", 2, new Set())).toBe("/village/village_breton/ecole-2.webp");
    expect(IMAGES_PRESENTES.size).toBe(44);
    expect(texteAlternatif(def("ecole"), 2)).toBe("L'école, étape 2 sur 4");
  });
});

describe("village dessiné : bâtiment -> matière / activité", () => {
  const CM1_TOUT = { classe: "CM1" as const, matieres_actives: ["MA", "FR", "QM", "EMC"] };

  it("chaque bâtiment ouvre la bonne matière ou activité", () => {
    const vers = Object.fromEntries(
      BATIMENTS.map((b) => {
        const c = cibleBatiment(b, CM1_TOUT, false);
        return [b.id, c.ouvert ? c.destination : null];
      }),
    );
    expect(vers).toEqual({
      ecole: { vers: "seance", matiere: "FR" },
      epicerie: { vers: "seance", matiere: "MA" },
      phare: { vers: "seance", matiere: "QM" },
      mairie: { vers: "seance", matiere: "EMC" },
      bibliotheque: { vers: "bibliotheque" },
      kiosque: { vers: "maison-jeux" },
      horloge: { vers: "defi" },
      poste: { vers: "seance", matiere: "FR" },
      moulin: { vers: "sciences-parcours" },
      chateau: { vers: "histoire" },
      port: { vers: "geo-parcours" },
    });
    expect(cibleBatiment(def("poste"), CM1_TOUT, true)).toEqual({ ouvert: true, destination: { vers: "dictee-maitresse" } });
  });

  it("CE2 : sciences, histoire, géographie fermés ; matière inactive fermée", () => {
    const ce2 = { classe: "CE2" as const, matieres_actives: ["MA"] };
    for (const id of ["moulin", "chateau", "port"]) {
      expect(cibleBatiment(def(id), ce2, false)).toEqual({ ouvert: false, raison: "Ce bâtiment s'ouvrira au CM1." });
    }
    expect(cibleBatiment(def("ecole"), ce2, false).ouvert).toBe(false);
    expect(cibleBatiment(def("poste"), ce2, false).ouvert).toBe(false);
    expect(cibleBatiment(def("epicerie"), ce2, false).ouvert).toBe(true);
  });
});

describe("village dessiné : banc d'essai de démo", () => {
  it("les scénarios donnent les étapes voulues avec le vrai calcul", () => {
    const fin = donneesDemoVillage("fin");
    const debut = donneesDemoVillage("debut");
    for (const b of BATIMENTS) {
      expect(etapeBatiment(b, fin)?.etape).toBe(4);
      expect(etapeBatiment(b, debut)?.etape).toBe(1);
    }
    expect(etapeBatiment(def("epicerie"), donneesDemoVillage("encours"))?.etape).toBe(4);
    expect(etapeBatiment(def("phare"), donneesDemoVillage("encours"))?.etape).toBe(2);
  });
});

describe("démo du village : scénario CE2", () => {
  it("profil CE2 : moulin, château et port fermés", async () => {
    const { profilDemoVillage, scenarioVillage } = await import("./demoVillage");
    expect(scenarioVillage("?village=ce2")).toBe("ce2");
    const p = profilDemoVillage("ce2");
    expect(p.classe).toBe("CE2");
    const fermes = BATIMENTS.filter((b) => !cibleBatiment(b, p, false).ouvert).map((b) => b.id);
    expect(fermes.sort()).toEqual(["chateau", "moulin", "port"]);
    expect(profilDemoVillage("encours").classe).toBe("CM1");
  });
});
