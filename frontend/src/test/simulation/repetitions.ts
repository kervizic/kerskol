// Simulation « les memes questions reviennent-elles ? » (outil de mesure).
//
// Joue N seances d'affilee avec le VRAI code de tirage (composeSession +
// createEngine/answerCurrent + generateExercise) sur le referentiel CE2 reel
// (fixture dumpee de la base, lib/voix/__fixtures__/referentiel-ce2.json), en
// faisant evoluer une progression qui imite calc_progression (serveur).
// Compte les questions EXACTES (exerciceSignature) repetees :
//   * dans une meme seance ;
//   * d'une seance a la suivante ;
//   * sur les 7 derniers jours (avant la seance), en distinguant si la
//     derniere fois la question avait ete reussie ou ratee.
// Aucun acces reseau, aucune base : tout est en memoire.

import { composeSession } from "../../domain/calcul/composer";
import { answerCurrent, createEngine, currentSlot } from "../../domain/calcul/engine";
import { exerciceSignature, generateExercise, type ExCalcul } from "../../domain/calcul/generator";
import { hashSeed, makeRng } from "../../domain/calcul/rng";
import { rowToSource, type RefRow } from "../../lib/voix/couverture";
import type { Classe, Competence, ProgressionDetail } from "../../lib/types";
import { QuestionsVues } from "../../domain/calcul/memoireQuestions";

const JOUR = 86_400_000;

export interface SimOptions {
  matieres: string[];
  seances: number; // nombre total de seances jouees
  seancesParJour: number;
  tauxReussite: number; // probabilite de bonne reponse
  graine: number;
  memoire: boolean; // true = memoire des questions vues (correctif)
}

export interface SimResultat {
  questions: number;
  doublonsSeance: number; // questions deja posees plus tot dans la MEME seance
  dejaVuesSeancePrecedente: number;
  dejaVues7j: number;
  dejaVues7jApresReussite: number;
  dejaVues7jApresErreur: number;
  dejaVuesTout: number; // question deja posee auparavant (sans limite de temps)
  dejaVues30jApresReussite: number; // derniere vue < 30 j ET reussie
  vuesAuMoins2: number; // questions distinctes vues >= 2 fois (toute la simu)
  vuesAuMoins3: number;
  distinctes: number;
  // distinctes / maxFois : questions differentes posees, et nombre de fois de la
  // plus repetee (calcules en fin de simulation).
  parCompetence: Record<string, { posees: number; dejaVues7j: number; distinctes?: number; maxFois?: number }>;
  top: Array<{ texte: string; competence: string; fois: number }>;
}

export function referentiel(rows: RefRow[]): { competences: Competence[]; sources: ExCalcul[] } {
  const comps = new Map<string, Competence>();
  rows.forEach((r, i) => {
    if (comps.has(r.competence)) return;
    comps.set(r.competence, {
      code: r.competence,
      matiere: r.matiere,
      domaine: r.domaine,
      libelle: r.competence,
      ordre: i,
      nb_niveaux: 4,
      actif: true,
      classe_min: r.classe_min as Classe,
      classe_max: r.classe_max as Classe,
    });
  });
  const sources = rows.map(rowToSource).filter((s): s is ExCalcul => s !== null);
  return { competences: [...comps.values()], sources };
}

// Copie TS de calc_progression (migration 0026), placement_depart = 1.
interface Hist {
  correct: boolean;
  t: number;
}
function calcProgression(code: string, hist: Hist[]): ProgressionDetail {
  let placementOk = false;
  let qplace = 0;
  let streak = 0;
  let risen = false;
  let place = 1;
  let niveau = 1;
  let nmax = 1;
  let ec = 0;
  let nb = 0;
  let derniere = 0;
  for (const r of hist) {
    derniere = r.t;
    if (!placementOk) {
      qplace++;
      if (r.correct) {
        streak++;
        place = Math.min(place + 1, 3);
        risen = true;
      } else {
        streak = 0;
        place = Math.max(place - 1, 1);
      }
      if ((!r.correct && risen) || qplace >= 5) {
        placementOk = true;
        if (place >= 3 && streak < 2) place = 2;
        niveau = place;
        nmax = Math.max(nmax, niveau);
        ec = 0.7;
        nb = 0;
      }
    } else {
      ec = 0.4 * (r.correct ? 1 : 0) + 0.6 * ec;
      nb++;
      if (ec >= 0.8 && nb >= 8 && niveau < 4) {
        niveau++;
        nb = 0;
      } else if (ec < 0.5 && niveau > 1) {
        niveau--;
        nb = 0;
      }
      nmax = Math.max(nmax, niveau);
    }
  }
  const niv = placementOk ? niveau : place;
  const delai = niv === 1 ? 1 : niv === 2 ? 3 : niv === 3 ? 7 : 30;
  return {
    competence: code,
    niveau: niv,
    niveau_max_atteint: Math.max(nmax, niv),
    placement_termine: placementOk,
    ema_courte: ec,
    derniere_reponse: new Date(derniere).toISOString(),
    prochaine_revision: new Date(derniere + delai * JOUR).toISOString(),
  };
}

// Stockage memoire (remplace localStorage dans la simulation).
function stockageMemoire(): Storage {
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

export function simuler(
  ref: { competences: Competence[]; sources: ExCalcul[] },
  o: SimOptions
): SimResultat {
  const rng = makeRng(o.graine);
  const hist = new Map<string, Hist[]>();
  const vues = new QuestionsVues("sim", stockageMemoire());
  // Journal de toutes les questions posees : signature -> instants + resultat.
  const journal = new Map<string, Array<{ t: number; ok: boolean }>>();
  const texteDe = new Map<string, { texte: string; competence: string }>();
  let precedente = new Set<string>();
  const res: SimResultat = {
    questions: 0,
    doublonsSeance: 0,
    dejaVuesSeancePrecedente: 0,
    dejaVues7j: 0,
    dejaVues7jApresReussite: 0,
    dejaVues7jApresErreur: 0,
    dejaVuesTout: 0,
    dejaVues30jApresReussite: 0,
    vuesAuMoins2: 0,
    vuesAuMoins3: 0,
    distinctes: 0,
    parCompetence: {},
    top: [],
  };
  const debut = Date.UTC(2026, 11, 1, 7, 0, 0);
  for (let k = 0; k < o.seances; k++) {
    const jour = Math.floor(k / o.seancesParJour);
    const rangJour = k % o.seancesParJour;
    let now = debut + jour * JOUR + rangJour * Math.floor((11 * 3_600_000) / Math.max(1, o.seancesParJour));
    // Amorce : une progression non vide saute le « plan de 1re seance » (maths
    // seules) pour que chaque matiere simulee soit jouee des la 1re seance.
    const progress = [
      { ...calcProgression("SIM.AMORCE", []), placement_termine: true },
      ...[...hist.entries()].map(([c, h]) => calcProgression(c, h)),
    ];
    const plan = composeSession({
      competences: ref.competences,
      prerequis: [],
      progress,
      sources: ref.sources,
      seed: hashSeed(o.graine, "compose", k),
      now,
      classe: "CE2",
      matieres: o.matieres,
      ...(o.memoire ? { questionsAEviter: vues.aEviter(now) } : {}),
    });
    let eng = createEngine(plan, hashSeed(o.graine, "engine", k));
    const cetteSeance = new Set<string>();
    let garde = 0;
    for (let slot = currentSlot(eng); slot && garde < 200; slot = currentSlot(eng), garde++) {
      const ex = slot.exercise;
      const sig = exerciceSignature(ex);
      const ok = rng() < o.tauxReussite;
      res.questions++;
      const pc = (res.parCompetence[ex.competence] ??= { posees: 0, dejaVues7j: 0 });
      pc.posees++;
      if (cetteSeance.has(sig)) res.doublonsSeance++;
      if (precedente.has(sig)) res.dejaVuesSeancePrecedente++;
      const avant = (journal.get(sig) ?? []).filter((e) => e.t < now);
      if (avant.length > 0) {
        res.dejaVuesTout++;
        const der = avant[avant.length - 1];
        if (der.ok && now - der.t < 30 * JOUR) res.dejaVues30jApresReussite++;
      }
      const passe = (journal.get(sig) ?? []).filter((e) => now - e.t <= 7 * JOUR && e.t < now);
      if (passe.length > 0) {
        res.dejaVues7j++;
        pc.dejaVues7j++;
        if (passe[passe.length - 1].ok) res.dejaVues7jApresReussite++;
        else res.dejaVues7jApresErreur++;
      }
      cetteSeance.add(sig);
      const j = journal.get(sig) ?? [];
      j.push({ t: now, ok });
      journal.set(sig, j);
      if (!texteDe.has(sig)) texteDe.set(sig, { texte: ex.prompt, competence: ex.competence });
      const h = hist.get(ex.competence) ?? [];
      h.push({ correct: ok, t: now });
      hist.set(ex.competence, h);
      if (o.memoire) vues.noter(sig, ok, now);
      eng = answerCurrent(eng, ok, { correctionRead: !ok }).state;
      now += 30_000;
    }
    precedente = cetteSeance;
  }
  const comptes = [...journal.entries()].map(([sig, l]) => ({ sig, fois: l.length }));
  res.distinctes = comptes.length;
  res.vuesAuMoins2 = comptes.filter((c) => c.fois >= 2).length;
  res.vuesAuMoins3 = comptes.filter((c) => c.fois >= 3).length;
  for (const c of comptes) {
    const pc = res.parCompetence[texteDe.get(c.sig)!.competence];
    if (!pc) continue;
    pc.distinctes = (pc.distinctes ?? 0) + 1;
    pc.maxFois = Math.max(pc.maxFois ?? 0, c.fois);
  }
  res.top = comptes
    .sort((a, b) => b.fois - a.fois)
    .slice(0, 15)
    .map((c) => ({ ...texteDe.get(c.sig)!, fois: c.fois }));
  return res;
}

// Taille REELLE de la banque d'une source (competence x niveau) : nombre
// d'enonces distincts sur `essais` graines.
export function tailleBanque(src: ExCalcul, essais = 400): number {
  const set = new Set<string>();
  for (let i = 0; i < essais; i++) set.add(exerciceSignature(generateExercise(src, hashSeed("banque", i))));
  return set.size;
}
