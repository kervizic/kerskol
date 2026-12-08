// Composition d'une seance (TS pur).
//
// Regles (docs/pedagogie.md + prompt) :
//   * ~12 exercices tires des competences DEBLOQUEES (prerequis atteint au
//     niveau_min via niveau_max_atteint).
//   * repartition indicative : ~40 % revisions dues, ~40 % lacunes,
//     ~20 % nouveaute / placement.
//   * exercices entrelaces par BLOCS de 2-3 d'une meme competence.
//   * debut facile, fin sur une reussite probable.
//   * 1re seance (aucune reponse encore) = competences SANS prerequis.

import { isUnlocked } from "../buildings";
import { classeDansMarge, classeRang } from "../../lib/types";
import type { Classe, Competence, Prerequis, ProgressionDetail } from "../../lib/types";
import { exerciceSignature, generateExercise, type ExCalcul, type GeneratedExercise, type ProblemContext } from "./generator";
import { classPlan, classUnlocks } from "./classes";
import { hashSeed, makeRng, pick, type Rng } from "./rng";
import { alterner, exerciceMatiere, exerciceType } from "./variete";
import { cleQuestion } from "./memoireQuestions";

// Cle d'alternance d'un item de seance : type (competence exacte) + matiere
// (1er segment du code) + niveau (departage « debut facile »).
function varieteKey(it: PlannedItem) {
  return {
    type: exerciceType(it.exercise.competence),
    matiere: exerciceMatiere(it.exercise.competence),
    niveau: it.exercise.niveau,
  };
}

export type { ProgressionDetail };

export type Category = "revision" | "lacune" | "nouveaute" | "placement";

export interface PlannedItem {
  exercise: GeneratedExercise;
  source: ExCalcul;
  category: Category;
}

export interface ComposeInput {
  competences: Competence[];
  prerequis: Prerequis[];
  progress: ProgressionDetail[];
  sources: ExCalcul[];
  seed: number;
  now: number; // ms epoch
  count?: number;
  classe?: Classe; // pilote la 1re seance et les competences presumees debloquees
  ctx?: ProblemContext; // personnalisation des enonces (mascotte/univers)
  matieres?: string[]; // matieres actives du profil (ex. ['MA','FR']) ; si absent, toutes
  domaines?: string[]; // sous-matieres actives (domaines de competences) ; si absent, toutes
  // Questions vues recemment (memoireQuestions : cle -> instant de la derniere
  // vue). Absent = comportement historique (aucune memoire inter-seances).
  questionsAEviter?: ReadonlyMap<string, number>;
}

function progMap(progress: ProgressionDetail[]): Record<string, ProgressionDetail> {
  const m: Record<string, ProgressionDetail> = {};
  for (const p of progress) m[p.competence] = p;
  return m;
}

// Retrouve la source (ex_calcul) pour une competence a un niveau donne, avec
// repli sur le niveau disponible le plus proche.
function findSource(sources: ExCalcul[], competence: string, niveau: number): ExCalcul | null {
  const forComp = sources.filter((s) => s.competence === competence);
  if (forComp.length === 0) return null;
  let best = forComp[0];
  let bestDist = Infinity;
  for (const s of forComp) {
    const d = Math.abs(s.niveau - niveau);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best;
}

interface BlockSpec {
  competence: string;
  niveau: number;
  category: Category;
  size: number;
}

// Premiere seance : pilotee par le plan de classe (aucune progression encore).
function composeFirstSession(
  classe: Classe,
  active: Competence[],
  sources: ExCalcul[],
  count: number,
  seed: number,
  rng: Rng,
  ctx?: ProblemContext,
  eviter?: ReadonlyMap<string, number>
): PlannedItem[] {
  const plan = classPlan(classe);
  const exists = (code: string) =>
    active.some((c) => c.code === code) && sources.some((s) => s.competence === code);

  const specs: BlockSpec[] = [];

  // Amorce : au plus 2 exercices de revision faciles (1 item par competence).
  const revision = Object.entries(plan.revision).filter(([code]) => exists(code));
  for (const [competence, niveau] of revision.slice(0, 2)) {
    specs.push({ competence, niveau, category: "revision", size: 1 });
  }

  // Coeur de la classe : remplit le reste par blocs de 2-3, une competence par
  // bloc tant que possible.
  const coeur = Object.entries(plan.coeur).filter(([code]) => exists(code));
  let remaining = count - specs.length;
  let ci = 0;
  while (remaining > 0 && coeur.length > 0 && ci < coeur.length) {
    const [competence, niveau] = coeur[ci];
    const size = Math.min(2, remaining); // blocs de 2 (variete, lot B)
    specs.push({ competence, niveau, category: "placement", size });
    remaining -= size;
    ci++;
  }

  // Alternance dure : jamais deux exercices du meme type (ni de la meme matiere
  // quand evitable) d'affilee, meme en 1re seance (coeur de classe souvent
  // mono-matiere -> au moins pas deux fois la meme competence).
  return alterner(materialize(specs, sources, seed, rng, ctx, eviter), varieteKey);
}

export function composeSession(input: ComposeInput): PlannedItem[] {
  const { competences, prerequis, sources, seed, now } = input;
  const classe: Classe = input.classe ?? "CE2";
  const count = input.count ?? 12;
  const rng = makeRng(seed);
  const byCode = progMap(input.progress);

  // Filtre par matieres ET sous-matieres actives du profil. Une competence est
  // retenue si sa matiere est active ET son domaine est actif (profils existants
  // = ['MA'] + toutes les sous-matieres). Absent = toutes (aucune restriction).
  const mats = input.matieres;
  const doms = input.domaines;
  // Portee par classe (lot 1) : une competence est candidate si sa portee
  // [classe_min, classe_max] chevauche la classe de l'enfant a +/- 1 an
  // (revision de la classe d'avant, un peu d'avance si elle est acquise). Une
  // competence sans portee declaree (demo / ancien referentiel) n'est pas
  // restreinte.
  const active = competences.filter(
    (c) =>
      c.actif !== false &&
      (!mats || mats.includes(c.matiere)) &&
      (!doms || doms.includes(c.domaine)) &&
      classeDansMarge(c.classe_min, c.classe_max, classe)
  );
  // --- Gate « competence de classe inferieure » (CE1 dediee pour un CE2) ----
  // Une competence dont la portee PLAFONNE sous la classe de l'enfant
  // (classe_max < classe) n'est PAS une candidate normale : elle ne doit jamais
  // arriver comme nouveaute / lacune / placement (sinon elle polluerait les
  // seances, p. ex. une competence [CE1,CE1] remonterait a Iris en CE2). Elle ne
  // revient qu'en REVISION, et seulement comme prerequis d'une competence LIEE
  // que l'enfant travaille mal (lacune ou revision due) : c'est exactement la
  // « marge -1 » du prompt. Pour un enfant dont la classe est <= classe_max
  // (p. ex. un CE1 sur une competence [CE1,CE1]), estSousNiveau est faux -> elle
  // reste une candidate normale, rien ne change. Sans aucune competence
  // sous-niveau active, tout ce bloc est inerte (comportement historique).
  const rang = classeRang(classe);
  const estSousNiveau = (c: Competence) =>
    c.classe_max != null && classeRang(c.classe_max) < rang;
  const activeNormal = active.filter((c) => !estSousNiveau(c));
  const sousNiveauCodes = new Set(active.filter(estSousNiveau).map((c) => c.code));

  // Une progression sert de reference "deja debloque". Une competence est
  // retenue si ses prerequis sont atteints OU si la classe la presume debloquee
  // (coeur/revision de la classe, prerequis presumes tant qu'ils ne sont pas
  // infirmes). Les competences sous-niveau sont ecartees du pool normal.
  const progForUnlock: Record<string, { niveau_max_atteint: number }> = {};
  for (const p of input.progress) progForUnlock[p.competence] = { niveau_max_atteint: p.niveau_max_atteint };
  // Un prerequis SOUS-NIVEAU (competence de classe inferieure, remediation) ne
  // verrouille pas la competence liee : sinon un prerequis CE1 -> CE2 masquerait
  // la competence CE2 d'Iris (aucune progression sur la competence CE1). Garde-fou
  // generique, toutes matieres (FR / QLM / EMC inclus), pas seulement le plan maths.
  const unlocked = activeNormal.filter(
    (c) =>
      isUnlocked(c.code, prerequis, progForUnlock as never, sousNiveauCodes) ||
      classUnlocks(classe, c.code)
  );

  // --- 1re seance : aucune reponse -> plan de la CLASSE -------------------
  // Impression « a son niveau » : au plus 2 exercices de revision faciles
  // (classe precedente, niveau eleve) en amorce, puis le coeur de la classe.
  const isFirstSession = input.progress.length === 0;
  if (isFirstSession) {
    return composeFirstSession(classe, active, sources, count, seed, rng, input.ctx, input.questionsAEviter);
  }

  // --- Classement des competences debloquees ------------------------------
  const revision: string[] = [];
  const lacune: string[] = [];
  const nouveaute: string[] = [];
  const solides: string[] = [];

  for (const c of unlocked) {
    const p = byCode[c.code];
    if (!p || !p.placement_termine) {
      nouveaute.push(c.code);
      continue;
    }
    const due =
      p.prochaine_revision != null && Date.parse(p.prochaine_revision) <= now;
    if (due) revision.push(c.code);
    else if (p.ema_courte < 0.7 || p.niveau <= 1) lacune.push(c.code);
    else solides.push(c.code);
  }

  // Remediation « classe d'avant » : pour chaque competence que l'enfant
  // travaille mal (lacune) ou revise (revision due), on ramene EN REVISION ses
  // prerequis de classe inferieure (competences sous-niveau actives). C'est le
  // seul canal par lequel une competence CE1 dediee ([CE1,CE1]) atteint un CE2 :
  // via une lacune sur la competence CE2 LIEE (prerequis CE1 -> CE2). Inerte s'il
  // n'existe aucune competence sous-niveau active (comportement historique).
  if (sousNiveauCodes.size > 0) {
    const enDifficulte = new Set<string>([...lacune, ...revision]);
    for (const r of prerequis) {
      if (
        enDifficulte.has(r.competence) &&
        sousNiveauCodes.has(r.prerequis) &&
        !revision.includes(r.prerequis)
      ) {
        revision.push(r.prerequis);
      }
    }
  }

  // --- Selection EQUILIBREE (lot B, cf. docs/pedagogie.md) ----------------
  // On FAVORISE les lacunes sans s'y FOCALISER :
  //   * ~1/3 lacunes, ~1/3 decouvertes (competences jamais travaillees, au
  //     niveau 1), ~1/3 consolidation variee (revisions dues + acquis) ;
  //   * equilibre entre matieres : les maths ne depassent pas ~40 % des items
  //     quand une autre matiere active a des candidats, et CHAQUE matiere active
  //     ayant au moins une competence jouable est presente si possible ;
  //   * variete : une competence par bloc de 2 items (gere les regles « pas plus
  //     de 2 du meme type d'affilee ni plus de 2 par seance », a l'assemblage).
  const matByCode: Record<string, string> = {};
  for (const c of active) matByCode[c.code] = c.matiere;

  const decouverte = nouveaute; // jamais travaillees / placement non fait (niveau 1)
  const lacunes = lacune; // difficultes (EMA courte < 0,7 ou niveau <= 1)
  const consolidation = [...revision, ...solides]; // revisions dues + acquis (varie)

  // Categorie NATURELLE de chaque competence (jamais reetiquetee lors d'un
  // remplissage croise) : la CE1 dediee remontee en remediation reste « revision ».
  const catByCode: Record<string, Category> = {};
  for (const c of decouverte) catByCode[c] = "nouveaute";
  for (const c of lacunes) catByCode[c] = "lacune";
  for (const c of consolidation) catByCode[c] = "revision";

  // --- Anti-repetition entre seances (Iris, 08/12) --------------------------
  // Avant : dans chaque reservoir, la PREMIERE competence (ordre fixe du
  // referentiel) etait toujours retenue pour sa matiere -> la meme competence
  // revenait a CHAQUE seance (ex. 5 seances de suite le meme jour). Avec des
  // banques de 2 questions par niveau (EMC / QM), l'enfant revoyait exactement
  // les memes questions. Desormais, a besoin egal (meme reservoir) :
  //   1. on prefere une competence qui a encore une question NON vue
  //      recemment a son niveau (memoire locale, si fournie) ;
  //   2. puis celle travaillee il y a le plus longtemps (derniere_reponse,
  //      deja servie par le serveur) : rotation equitable ;
  //   3. puis l'ordre du referentiel (stable, deterministe).
  const eviter = input.questionsAEviter;
  const neufCache = new Map<string, boolean>();
  const aDuNeuf = (code: string): boolean => {
    if (!eviter || eviter.size === 0) return true;
    const memo = neufCache.get(code);
    if (memo !== undefined) return memo;
    const p = byCode[code];
    const niveau = clampNiveau(p ? p.niveau : 1);
    const src = findSource(sources, code, niveau);
    let neuf = true;
    if (src) {
      neuf = false;
      const eff: ExCalcul = { ...src, niveau };
      for (let i = 0; i < SONDES_FRAICHEUR && !neuf; i++) {
        const ex = generateExercise(eff, hashSeed(seed, "sonde", code, i), { ctx: input.ctx });
        neuf = !eviter.has(cleQuestion(exerciceSignature(ex)));
      }
    }
    neufCache.set(code, neuf);
    return neuf;
  };
  const derniereFois = (code: string): number => {
    const d = byCode[code]?.derniere_reponse;
    const t = d ? Date.parse(d) : NaN;
    return Number.isNaN(t) ? -Infinity : t;
  };
  const prioriser = (pool: string[]): string[] =>
    pool
      .map((c, i) => ({ c, i, f: aDuNeuf(c) ? 0 : 1, d: derniereFois(c) }))
      .sort((a, b) => a.f - b.f || a.d - b.d || a.i - b.i)
      .map((x) => x.c);

  // Reservoirs ~1/3 chacun, parcourus en round-robin : favorise les lacunes SANS
  // s'y focaliser (decouvertes et consolidation a parts egales).
  const reservoirs: string[][] = [lacunes, decouverte, consolidation].map(prioriser);

  // Matieres actives ayant au moins un candidat (competence debloquee).
  const poolAll = [...lacunes, ...decouverte, ...consolidation];
  const matieresPresentes = [...new Set(poolAll.map((c) => matByCode[c]).filter(Boolean))];
  const multiMatiere = matieresPresentes.length >= 2;
  // Rotation EQUITABLE (melange pilote par la graine) : l'ordre de service des
  // matieres varie d'une seance a l'autre. Quand il y a plus de matieres actives
  // que de blocs (ex. 7 matieres pour 6 blocs), aucune n'est toujours ecartee.
  for (let i = matieresPresentes.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [matieresPresentes[i], matieresPresentes[j]] = [matieresPresentes[j], matieresPresentes[i]];
  }

  const BLOCK = 2; // items par bloc (variete : jamais 3 du meme type d'affilee)
  const nbBlocks = Math.max(1, Math.floor(count / BLOCK));
  // Plafond maths (en blocs) quand une autre matiere a des candidats (<= ~40 %).
  const maxMaBlocks = multiMatiere
    ? Math.max(1, Math.round((count * 0.4) / BLOCK))
    : nbBlocks;

  const chosen: Array<{ competence: string; category: Category }> = [];
  const seen = new Set<string>();
  let maBlocks = 0;
  const peut = (code: string) => {
    if (seen.has(code)) return false;
    if (matByCode[code] === "MA" && maBlocks >= maxMaBlocks) return false;
    return true;
  };
  const prendre = (code: string) => {
    seen.add(code);
    if (matByCode[code] === "MA") maBlocks++;
    chosen.push({ competence: code, category: catByCode[code] ?? "lacune" });
  };

  // 1) Presence : au moins un bloc par matiere active ayant un candidat, en
  //    partant du besoin le plus fort (lacune > decouverte > consolidation).
  for (const mat of matieresPresentes) {
    if (chosen.length >= nbBlocks) break;
    for (const pool of reservoirs) {
      const code = pool.find((c) => matByCode[c] === mat && peut(c));
      if (code) {
        prendre(code);
        break;
      }
    }
  }

  // 2) Remplissage en round-robin des trois reservoirs (~1/3 chacun), dans la
  //    limite du plafond maths, jusqu'a nbBlocks ou epuisement des candidats.
  let encore = true;
  while (chosen.length < nbBlocks && encore) {
    encore = false;
    for (const pool of reservoirs) {
      if (chosen.length >= nbBlocks) break;
      const fresh = pool.filter((c) => peut(c));
      if (fresh.length > 0) {
        // Prefere une competence qui a encore des questions non vues (sans
        // memoire, `neufs` === `fresh` : tirage historique inchange).
        const neufs = fresh.filter(aDuNeuf);
        prendre(pick(rng, neufs.length > 0 ? neufs : fresh));
        encore = true;
      }
    }
  }

  // Repli : si rien n'a ete choisi (cas limite), prendre les debloquees.
  if (chosen.length === 0) {
    for (const c of unlocked) chosen.push({ competence: c.code, category: "lacune" });
  }

  const specsRaw = chosen.map(({ competence, category }) => {
    const p = byCode[competence];
    const niveau = clampNiveau(p ? p.niveau : 1);
    return { competence, niveau, category };
  });

  const specs = buildBlocks(specsRaw, count);
  // Alternance dure appliquee APRES la composition (ordre facile->difficile en
  // entree, l'alternance la respecte a contraintes egales) : aucune repetition
  // de type d'affilee, aucune de matiere quand une autre matiere active reste.
  return alterner(materialize(specs, sources, seed, rng, input.ctx, eviter), varieteKey);
}

function clampNiveau(n: number): number {
  return Math.max(1, Math.min(4, n || 1));
}

// Tailles de blocs : 2 items chacun (variete, lot B). Un bloc de 2 garantit « au
// plus 2 exercices du meme type d'affilee » (une competence par bloc) et, comme
// une competence n'est jamais reprise, « au plus 2 par seance » pour ce type.
// `b` = nombre de blocs effectivement retenus (<= count/2).
function planSizes(numBlocks: number, count: number): number[] {
  if (numBlocks <= 0 || count < 2) return [];
  const b = Math.max(1, Math.min(numBlocks, Math.floor(count / 2)));
  return new Array<number>(b).fill(2);
}

// Ordonne les competences choisies (facile au debut, reussite probable a la
// fin), retient autant de blocs que `count` le permet, puis attribue les tailles.
function buildBlocks(
  base: Array<{ competence: string; niveau: number; category: Category }>,
  count: number
): BlockSpec[] {
  if (base.length === 0) return [];

  const ordered = base.slice();
  const catRank: Record<Category, number> = {
    revision: 0,
    lacune: 1,
    placement: 2,
    nouveaute: 3,
  };
  // Ordre : niveau croissant (debut facile). A niveau egal, revisions d'abord.
  ordered.sort((a, b) => a.niveau - b.niveau || catRank[a.category] - catRank[b.category]);

  const sizes = planSizes(ordered.length, count);
  let kept = ordered.slice(0, sizes.length);

  // Variete : entrelace les blocs par MATIERE en tourniquet (evite un gros
  // paquet de maths puis un gros paquet de francais), en gardant l'ordre interne
  // de chaque matiere (niveau croissant). Le prefixe du code est la matiere.
  const parMat = new Map<string, typeof kept>();
  for (const b of kept) {
    const m = b.competence.split(".")[0];
    const file = parMat.get(m);
    if (file) file.push(b);
    else parMat.set(m, [b]);
  }
  if (parMat.size > 1) {
    const files = [...parMat.values()];
    const tourniquet: typeof kept = [];
    while (tourniquet.length < kept.length) {
      for (const f of files) {
        const next = f.shift();
        if (next) tourniquet.push(next);
      }
    }
    kept = tourniquet;
  }

  // Fin sur reussite : remonter un bloc "facile" (revision/lacune, niveau bas)
  // en derniere position s'il ne s'y trouve pas deja.
  const easyIdx = kept
    .map((b, i) => ({ b, i }))
    .filter(({ b }) => b.category === "revision" || b.category === "lacune")
    .sort((x, y) => x.b.niveau - y.b.niveau)[0]?.i;
  if (easyIdx != null && easyIdx !== kept.length - 1) {
    const [easy] = kept.splice(easyIdx, 1);
    kept.push(easy);
  }

  return kept.map((b, i) => ({ ...b, size: sizes[i] }));
}

// Nombre de tirages tentes pour produire un enonce DISTINCT dans la seance avant
// d'abandonner cet item (banque de la competence epuisee a ce niveau).
const MAX_TIRAGES_DISTINCTS = 12;
// Avec une memoire inter-seances, plus d'essais pour trouver une question non
// vue recemment dans une banque deja bien entamee.
const MAX_TIRAGES_AVEC_MEMOIRE = 24;
// Sondes pour savoir si une competence a encore une question non vue.
const SONDES_FRAICHEUR = 12;

function materialize(
  specs: BlockSpec[],
  sources: ExCalcul[],
  seed: number,
  rng: Rng,
  ctx?: ProblemContext,
  eviter?: ReadonlyMap<string, number>
): PlannedItem[] {
  const items: PlannedItem[] = [];
  const avecMemoire = Boolean(eviter && eviter.size > 0);
  const essais = avecMemoire ? MAX_TIRAGES_AVEC_MEMOIRE : MAX_TIRAGES_DISTINCTS;
  // Signatures deja presentes dans la seance : garantit qu'une meme question
  // (meme enonce ou meme item de banque) n'apparait jamais deux fois, A
  // L'INTERIEUR d'un bloc comme ENTRE deux competences. Cause historique du bug :
  // un bloc de 2-3 items d'une competence a petite banque (EMC/QM : 2 items par
  // niveau) retirait le meme item ; aucune deduplication n'existait.
  const seen = new Set<string>();
  let idx = 0;
  for (const spec of specs) {
    const source = findSource(sources, spec.competence, spec.niveau);
    if (!source) continue;
    const eff: ExCalcul = { ...source, niveau: spec.niveau };
    for (let k = 0; k < spec.size; k++) {
      // Une seule avancee du RNG par item (preserve le determinisme en l'absence
      // de collision) ; les tentatives supplementaires salent la graine sans
      // reconsommer le flux.
      const sel = Math.floor(rng() * 1e9);
      let chosen: GeneratedExercise | null = null;
      // Repli si la banque est epuisee cote memoire : la question vue il y a le
      // plus longtemps (jamais une question deja posee DANS cette seance).
      let repli: GeneratedExercise | null = null;
      let repliT = Infinity;
      for (let attempt = 0; attempt < essais; attempt++) {
        const s =
          attempt === 0
            ? hashSeed(seed, spec.competence, spec.niveau, idx, sel)
            : hashSeed(seed, spec.competence, spec.niveau, idx, sel, "dedup", attempt);
        const cand = generateExercise(eff, s, { ctx });
        const sig = exerciceSignature(cand);
        if (seen.has(sig)) continue;
        const vueLe = avecMemoire ? eviter!.get(cleQuestion(sig)) : undefined;
        if (vueLe === undefined) {
          chosen = cand;
          break;
        }
        if (vueLe < repliT) {
          repli = cand;
          repliT = vueLe;
        }
      }
      // Banque epuisee : on accepte de reprendre une question deja vue pour le
      // 1er item du bloc (la notion reste travaillee), mais pas pour le 2e (la
      // seance est un peu plus courte plutot que de repeter deux questions).
      if (!chosen && (k === 0 || !avecMemoire)) chosen = repli;
      idx++;
      // Impossible de produire un enonce distinct (banque epuisee) : on saute cet
      // item plutot que de repeter la question. La seance est alors un peu plus
      // courte, ce qui est preferable a une repetition.
      if (!chosen) continue;
      seen.add(exerciceSignature(chosen));
      items.push({ source: eff, category: spec.category, exercise: chosen });
    }
  }
  return items;
}
