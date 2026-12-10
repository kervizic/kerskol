// Anti-repetition des questions (Manu, 08/12 : « ma fille a les questions
// plusieurs fois »). Couvre :
//   * aucune question repetee dans une seance (meme avec la memoire) ;
//   * une question REUSSIE ne revient pas avant RETOUR_REUSSIE_JOURS ;
//   * une question RATEE peut revenir des le lendemain ;
//   * rotation : la competence jouee le plus recemment n'est plus retenue
//     systematiquement ;
//   * reprise apres erreur limitee (1 par notion, jamais en chaine, jamais
//     juste apres) ;
//   * defi chrono : pas la meme question deux fois de suite.

import { describe, it, expect } from "vitest";
import { composeSession, type PlannedItem, type ProgressionDetail } from "./composer";
import { answerCurrent, createEngine, currentSlot, MAX_RATTRAPAGES_PAR_COMPETENCE, type EngineState } from "./engine";
import { exerciceSignature, generateExercise, type ExCalcul } from "./generator";
import { cleQuestion, QuestionsVues, RETOUR_RATEE_JOURS, RETOUR_REUSSIE_JOURS } from "./memoireQuestions";
import { buildDefiExercise } from "./defi";
import { SEED_SOURCES } from "./seedSources";
import type { Competence } from "../../lib/types";

const JOUR = 86_400_000;
const T0 = Date.UTC(2026, 11, 8, 8, 0, 0);

function stockage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, v),
  };
}

function comp(code: string, matiere = "MA", domaine = "calcul_mental"): Competence {
  return { code, matiere, domaine, libelle: code, ordre: 1, nb_niveaux: 4, actif: true, classe_min: "CE2", classe_max: "CE2" } as Competence;
}

function prog(code: string, over: Partial<ProgressionDetail> = {}): ProgressionDetail {
  return {
    competence: code,
    niveau: 2,
    niveau_max_atteint: 2,
    placement_termine: true,
    ema_courte: 0.5, // lacune
    derniere_reponse: new Date(T0 - JOUR).toISOString(),
    prochaine_revision: null,
    ...over,
  };
}

const sigs = (plan: PlannedItem[]) => plan.map((p) => exerciceSignature(p.exercise));

// --- Memoire --------------------------------------------------------------
describe("memoire des questions vues", () => {
  it("reussie : evitee pendant RETOUR_REUSSIE_JOURS ; ratee : RETOUR_RATEE_JOURS", () => {
    const m = new QuestionsVues("p", stockage());
    m.noter("q-ok", true, T0);
    m.noter("q-ko", false, T0);
    const k = (s: string) => cleQuestion(s);
    expect(m.aEviter(T0 + 1000).has(k("q-ok"))).toBe(true);
    expect(m.aEviter(T0 + 1000).has(k("q-ko"))).toBe(true);
    expect(m.aEviter(T0 + RETOUR_RATEE_JOURS * JOUR + 1).has(k("q-ko"))).toBe(false);
    expect(m.aEviter(T0 + (RETOUR_REUSSIE_JOURS - 1) * JOUR).has(k("q-ok"))).toBe(true);
    expect(m.aEviter(T0 + RETOUR_REUSSIE_JOURS * JOUR + 1).has(k("q-ok"))).toBe(false);
  });

  it("delais voulus : reussie 30 jours, ratee des le lendemain", () => {
    expect(RETOUR_REUSSIE_JOURS).toBe(30);
    expect(RETOUR_RATEE_JOURS).toBe(1);
  });

  it("une reussie n'est pas oubliee avant la fin de son delai (purge au fil des notes)", () => {
    const m = new QuestionsVues("p", stockage());
    m.noter("q-ok", true, T0);
    // Une autre note juste avant l'echeance declenche la purge des vieilles entrees.
    const presque = T0 + (RETOUR_REUSSIE_JOURS - 1) * JOUR;
    m.noter("autre", true, presque);
    expect(m.aEviter(presque + 1000).has(cleQuestion("q-ok"))).toBe(true);
  });

  it("la derniere reponse fait foi (ratee puis reussie -> evitee longtemps)", () => {
    const m = new QuestionsVues("p", stockage());
    m.noter("q", false, T0);
    m.noter("q", true, T0 + 1000);
    expect(m.aEviter(T0 + 3 * JOUR).has(cleQuestion("q"))).toBe(true);
  });

  it("memoire separee par profil, et stockage en panne sans erreur", () => {
    const st = stockage();
    new QuestionsVues("a", st).noter("q", true, T0);
    expect(new QuestionsVues("b", st).aEviter(T0).size).toBe(0);
    const casse = { ...stockage(), getItem: () => { throw new Error("x"); }, setItem: () => { throw new Error("x"); } } as Storage;
    const m = new QuestionsVues("p", casse);
    expect(() => m.noter("q", true, T0)).not.toThrow();
    expect(m.aEviter(T0).size).toBe(0);
    expect(new QuestionsVues("p", null).aEviter(T0).size).toBe(0);
  });

  it("ne stocke jamais le texte de la question (empreinte seulement)", () => {
    const st = stockage();
    new QuestionsVues("p", st).noter("Quelle est la capitale de la France ?", true, T0);
    expect(st.getItem("kerskol_questions_vues_p")).not.toContain("capitale");
  });
});

// --- Composeur ------------------------------------------------------------
describe("composeur : pas de retour d'une question reussie avant N jours", () => {
  // Banques assez grandes au niveau 2 (240, ~2000 et 99 questions distinctes).
  const COMPS = [comp("MA.CM.SOMMES_DIFF"), comp("MA.NUM.COMPARER", "MA", "numeration"), comp("MA.CM.COMPL_100_1000")];
  const PROG = COMPS.map((c) => prog(c.code));
  const composer = (seed: number, now: number, eviter?: ReadonlyMap<string, number>) =>
    composeSession({
      competences: COMPS,
      prerequis: [],
      progress: PROG,
      sources: SEED_SOURCES,
      seed,
      now,
      classe: "CE2",
      count: 6,
      questionsAEviter: eviter,
    });

  it("aucune question en double dans une seance, avec ou sans memoire", () => {
    const m = new QuestionsVues("p", stockage());
    for (let k = 0; k < 20; k++) {
      const plan = composer(100 + k, T0 + k * JOUR, m.aEviter(T0 + k * JOUR));
      const s = sigs(plan);
      expect(new Set(s).size).toBe(s.length);
      for (const x of s) m.noter(x, true, T0 + k * JOUR);
    }
  });

  it("10 seances d'affilee, tout reussi : aucune question ne revient", () => {
    const m = new QuestionsVues("p", stockage());
    const vues = new Set<string>();
    let total = 0;
    for (let k = 0; k < 10; k++) {
      const now = T0 + k * 3_600_000;
      const plan = composer(7 + k, now, m.aEviter(now));
      for (const x of sigs(plan)) {
        expect(vues.has(x)).toBe(false);
        vues.add(x);
        m.noter(x, true, now);
        total++;
      }
    }
    expect(total).toBeGreaterThan(40);
  });

  it("sans memoire (avant correctif), des questions revenaient", () => {
    const vues = new Set<string>();
    let repetees = 0;
    for (let k = 0; k < 10; k++) {
      for (const x of sigs(composer(7 + k, T0 + k * 3_600_000))) {
        if (vues.has(x)) repetees++;
        vues.add(x);
      }
    }
    expect(repetees).toBeGreaterThan(0);
  });

  it("banque epuisee : une seule question, celle vue il y a le plus longtemps", () => {
    // Petite banque EMC (2 items par niveau) : les deux items deja vus.
    // EMC.CE1_ENTRAIDE (et non plus une notion CE2 : le lot questions-plus 2
    // les a toutes portees a 10 questions par niveau).
    const C = [comp("EMC.CE1_ENTRAIDE", "EMC", "respect")];
    const SRC: ExCalcul[] = [{ ...SEED_SOURCES[0], exerciceId: "e", competence: "EMC.CE1_ENTRAIDE", niveau: 1, operation: "emc", forme: "qm" as ExCalcul["forme"], params: {}, support: "aucun", correctionStrategie: null }];
    const items = new Set<string>();
    for (let i = 0; i < 50; i++) items.add(exerciceSignature(generateExercise(SRC[0], i)));
    expect(items.size).toBe(2);
    const [a, b] = [...items];
    const eviter = new Map([[cleQuestion(a), T0 - 2 * JOUR], [cleQuestion(b), T0 - JOUR]]);
    const plan = composeSession({ competences: C, prerequis: [], progress: [prog("EMC.CE1_ENTRAIDE", { niveau: 1 })], sources: SRC, seed: 3, now: T0, classe: "CE2", count: 2, questionsAEviter: eviter });
    // Une seule question (la plus anciennement vue) au lieu de deux : la notion
    // reste travaillee, sans reposer les deux memes questions.
    expect(sigs(plan)).toEqual([a]);
  });
});

describe("composeur : rotation des competences", () => {
  it("a besoin egal, la competence jouee le plus recemment cede la place", () => {
    const C = [comp("EMC.REPUBLIQUE.DROITS", "EMC", "republique"), comp("EMC.RESPECT.POLITESSE", "EMC", "respect")];
    const SRC: ExCalcul[] = C.map((c) => ({ ...SEED_SOURCES[0], exerciceId: c.code, competence: c.code, niveau: 1, operation: "emc", forme: "qm" as ExCalcul["forme"], params: {}, support: "aucun", correctionStrategie: null }));
    // DROITS (1re dans le referentiel) jouee a l'instant, POLITESSE il y a 3 jours :
    // un seul bloc -> POLITESSE est retenue (avant : toujours DROITS).
    const P = [
      prog("EMC.REPUBLIQUE.DROITS", { niveau: 1, derniere_reponse: new Date(T0 - 60_000).toISOString() }),
      prog("EMC.RESPECT.POLITESSE", { niveau: 1, derniere_reponse: new Date(T0 - 3 * JOUR).toISOString() }),
    ];
    const plan = composeSession({ competences: C, prerequis: [], progress: P, sources: SRC, seed: 1, now: T0, classe: "CE2", count: 2, matieres: ["EMC"] });
    expect(plan.length).toBeGreaterThan(0);
    expect(plan.every((p) => p.exercise.competence === "EMC.RESPECT.POLITESSE")).toBe(true);
  });
});

// --- Moteur : reprise apres erreur ---------------------------------------
function planMixte(): PlannedItem[] {
  const a = { ...SEED_SOURCES.find((s) => s.competence === "MA.TABLES.2")!, niveau: 2 };
  const b = { ...SEED_SOURCES.find((s) => s.competence === "MA.CM.DOUBLES")!, niveau: 2 };
  const out: PlannedItem[] = [];
  for (let i = 0; i < 4; i++) {
    out.push({ source: a, category: "lacune", exercise: generateExercise(a, 500 + i) });
    out.push({ source: b, category: "lacune", exercise: generateExercise(b, 900 + i) });
  }
  return out;
}

describe("moteur : reprise d'une question ratee, limitee", () => {
  it("au plus MAX_RATTRAPAGES_PAR_COMPETENCE reprise(s) par notion, jamais en chaine", () => {
    let st: EngineState = createEngine(planMixte(), 42);
    const vus: string[] = [];
    let garde = 0;
    for (let s = currentSlot(st); s && garde < 50; s = currentSlot(st), garde++) {
      vus.push(exerciceSignature(s.exercise));
      // Toujours faux sur TABLES.2 (correction lue), juste ailleurs.
      const faux = s.exercise.competence === "MA.TABLES.2" && !st.comps["MA.TABLES.2"].dropped;
      st = answerCurrent(st, !faux, { correctionRead: true }).state;
    }
    const reprises = st.slots.filter((x) => x.exercise.rattrapage && x.exercise.competence === "MA.TABLES.2");
    expect(reprises.length).toBeLessThanOrEqual(MAX_RATTRAPAGES_PAR_COMPETENCE);
    expect(new Set(vus).size).toBe(vus.length); // jamais la meme question
  });

  it("une reprise ratee ne declenche pas une nouvelle reprise", () => {
    let st: EngineState = createEngine(planMixte(), 7);
    // 1re erreur sur la notion courante -> reprise prevue.
    const code = currentSlot(st)!.exercise.competence;
    let r = answerCurrent(st, false, { correctionRead: true });
    expect(r.event.reinserted).toBe(true);
    st = r.state;
    // Avance jusqu'a la reprise en repondant juste, puis la rate.
    let garde = 0;
    while (currentSlot(st) && !currentSlot(st)!.exercise.rattrapage && garde++ < 20) {
      st = answerCurrent(st, true).state;
    }
    const rep = currentSlot(st)!;
    expect(rep.exercise.competence).toBe(code);
    r = answerCurrent(st, false, { correctionRead: true });
    expect(r.event.reinserted).toBe(false);
  });

  it("la reprise n'arrive jamais juste apres la question ratee", () => {
    for (let seed = 1; seed <= 30; seed++) {
      let st: EngineState = createEngine(planMixte(), seed);
      const code = currentSlot(st)!.exercise.competence;
      st = answerCurrent(st, false, { correctionRead: true }).state;
      expect(currentSlot(st)!.exercise.competence).not.toBe(code);
    }
  });
});

// --- Defi chrono ------------------------------------------------------------
describe("defi chrono : pas la meme question coup sur coup", () => {
  it("evite les dernieres questions posees", () => {
    const recentes: string[] = [];
    let repet = 0;
    for (let i = 0; i < 200; i++) {
      const g = buildDefiExercise(SEED_SOURCES, ["MA.TABLES.2"], 1000 + i, undefined, new Set(recentes))!;
      const s = exerciceSignature(g);
      if (recentes.includes(s)) repet++;
      recentes.push(s);
      if (recentes.length > 8) recentes.shift();
    }
    expect(repet).toBe(0);
  });

  it("sans liste a eviter : comportement historique inchange", () => {
    const a = buildDefiExercise(SEED_SOURCES, ["MA.TABLES.2"], 77);
    const b = buildDefiExercise(SEED_SOURCES, ["MA.TABLES.2"], 77, undefined, new Set());
    expect(exerciceSignature(a!)).toBe(exerciceSignature(b!));
  });
});
