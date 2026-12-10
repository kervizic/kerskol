// Verbalisation cote client : transforme un nombre ou un enonce de calcul en
// SEQUENCE de cles logiques de clips (ex. "num:27", "op:divise"). Pur et teste.
//
// Important : cette decomposition NE depend PAS de l'orthographe. Elle doit
// seulement refleter QUELS clips atomiques existent (nombres 0..999 + milliers
// 1000..10000 + operateurs), ce qui est garanti cote generation par
// tools/tts/nombres_fr.py (fonction decomposer). Le texte francais ("vingt-sept")
// est produit une seule fois a la generation ; le front n'en a jamais besoin.

export const MAX_NOMBRE = 10000;

// glyphes d'operateur rencontres dans les enonces -> cle logique
const OP_GLYPHS: Record<string, string> = {
  "+": "op:plus",
  "-": "op:moins",
  "−": "op:moins", // − (minus U+2212, utilise dans les enonces)
  "×": "op:fois", // ×
  "*": "op:fois",
  "x": "op:fois",
  "÷": "op:divise", // ÷
  "/": "op:divise",
  "=": "op:egale",
};

// amorces verbales reconnues en tete d'enonce (texte -> cle), ordre = priorite
// « Comment se lit le nombre » et « Écris en lettres le nombre » : clips deja
// enregistres mais jamais branches avant le 08/12 (le lecteur ne disait que le
// nombre).
const AMORCES: Array<[RegExp, string]> = [
  [/^combien\s+font\b/i, "amorce:combien-font"],
  [/^combien\s+de\s+fois\b/i, "amorce:combien-de-fois"],
  [/^le\s+double\s+de\b/i, "amorce:le-double-de"],
  [/^la\s+moiti[ée]\s+de\b/i, "amorce:la-moitie-de"],
  [/^comment\s+se\s+lit\s+le\s+nombre\b/i, "amorce:comment-se-lit"],
  [/^[ée]cris\s+en\s+lettres\s+le\s+nombre\b/i, "amorce:ecris-en-lettres"],
];

// MOTS ENTRE LES NOMBRES (retour d'Iris, 08/12 : « Combien de fois 5 dans 35 ? »
// etait lu sans « dans »). Le lecteur sautait tout mot qui n'etait ni amorce, ni
// nombre, ni operateur. Un bout de texte entre deux jetons est desormais lu S'IL
// EST ENTIEREMENT COUVERT par des morceaux deja enregistres (liste fermee
// ci-dessous, cles presentes dans le manifeste : verifie par les tests). Sinon il
// reste muet, exactement comme avant (jamais de nouveau trou, jamais de bouton
// grise en plus). `entre` : morceau lu seulement entre deux nombres ;
// `avantNombre` : seulement juste avant un nombre (« Dans 7458, ... »).
const RANGS_QUESTION = ["milliers", "centaines", "dizaines", "unités"] as const;
const MOTS_CONNUS: Array<{ re: RegExp; cle: string; entre?: boolean; avantNombre?: boolean }> = [
  { re: /^dans\b/i, cle: "frag:dans", entre: true },
  // « Dans 7458, quel est le chiffre des dizaines ? » (10/12, MA.NUM.DECOMPOSER) :
  // « Dans » en tete devant le nombre, puis la question en un seul morceau par
  // rang (intonation de question).
  { re: /^dans\b/i, cle: "frag:dans", avantNombre: true },
  ...RANGS_QUESTION.map((r) => ({
    re: new RegExp(`^quel\\s+est\\s+le\\s+chiffre\\s+des\\s+${r}(?![\\p{L}])`, "iu"),
    cle: `frag:quel-est-le-chiffre-des-${slugFragment(r)}`,
  })),
  // « 57 ÷ 2 = [q] reste [r] » (MA.CM.DIV_RESTE). Son frag:reste fabrique avec le
  // lot questions-plus 1 (SONS-A-FAIRE.md), en ligne depuis le 09/12.
  { re: /^reste\b/i, cle: "frag:reste" },
  // « = » entre une unite et la case reponse (« 17 cm = [q] mm ») : le glyphe
  // ne touche aucun chiffre, il n'est donc pas pris comme operateur plus haut.
  { re: /^=/, cle: "op:egale" },
  { re: /^le\s+quart\s+de\b/i, cle: "frag:le-quart-de" },
  { re: /^le\s+tiers\s+de\b/i, cle: "frag:le-tiers-de" },
  { re: /^la\s+moiti[ée]\s+de\b/i, cle: "frag:la-moitie-de" },
  { re: /^le\s+double\s+de\b/i, cle: "frag:le-double-de" },
  { re: /^le\s+cinqui[èe]me\s+de\b/i, cle: "frag:le-cinquieme-de" },
  { re: /^le\s+dixi[èe]me\s+de\b/i, cle: "frag:le-dixieme-de" },
  // unites (sensibles a la casse : « L », « cL », « dL » ; jamais « l' »)
  { re: /^mm(?![\p{L}'’])/u, cle: "frag:mm" },
  { re: /^cm(?![\p{L}'’])/u, cle: "frag:cm" },
  { re: /^km(?![\p{L}'’])/u, cle: "frag:km" },
  { re: /^m(?![\p{L}'’])/u, cle: "frag:m" },
  { re: /^kg(?![\p{L}'’])/u, cle: "frag:kg" },
  { re: /^g(?![\p{L}'’])/u, cle: "frag:g" },
  { re: /^cL(?![\p{L}'’])/u, cle: "frag:cl" },
  { re: /^dL(?![\p{L}'’])/u, cle: "frag:dl" },
  { re: /^L(?![\p{L}'’])/u, cle: "frag:l" },
  { re: /^min(?![\p{L}'’])/u, cle: "frag:min" },
  { re: /^h(?![\p{L}'’])/u, cle: "frag:h" },
];

/**
 * Morceaux ECRITS dans MOTS_CONNUS dont le son n'est pas encore en ligne : ils
 * restent inertes (jamais utilises) pour ne pas rendre muet un enonce qui se lit
 * aujourd'hui. A VIDER quand deploy_lot.py a mis le son dans le manifeste (le
 * test verbalize « briques en attente » echoue alors pour le rappeler).
 */
export const BRIQUES_EN_ATTENTE: ReadonlySet<string> = new Set<string>([
  // 10/12, chiffre d'un rang + nombre a trous (tools/tts/data/cles_valeur_chiffre_court.txt)
  ...RANGS_QUESTION.map((r) => `frag:quel-est-le-chiffre-des-${slugFragment(r)}`),
  "frag:combien",
]);
const MOTS_ACTIFS = MOTS_CONNUS.filter((m) => !BRIQUES_EN_ATTENTE.has(m.cle));

/** Cles de tous les morceaux que l'assemblage d'enonce peut utiliser (tests). */
export const CLES_MOTS_ENONCE: readonly string[] = [
  ...AMORCES.map(([, c]) => c),
  ...MOTS_ACTIFS.map((m) => m.cle),
];

/** Trou AU MILIEU d'une operation (« 7458 = 7000 + 400 + [q] + 8 », 10/12) :
 *  dit « combien » (sinon on entendrait « plus plus »). Case en fin d'enonce
 *  (« 2 + 5 = [q] ») : toujours sans son. */
export const CLE_TROU = "frag:combien";
const TROU_ACTIF = !BRIQUES_EN_ATTENTE.has(CLE_TROU);

// Ponctuation, espaces et cases-reponses ([q], [r]) : sans son.
const SANS_SON = /^(?:[\s.,;:!?()«»"“”'’…]|\[q\]|\[r\])+/u;

// Cles d'un bout de texte s'il est ENTIEREMENT couvert par MOTS_CONNUS, sinon
// null (le bout reste muet).
// `cible` : lecture une fois TOUTES les briques en attente en ligne (tests).
function couvrirSegment(
  seg: string, entreDeuxNombres: boolean, avantNombre: boolean, entreDeuxOps: boolean, cible: boolean,
): string[] | null {
  if (entreDeuxOps && (TROU_ACTIF || cible) && /^\s*\[q\]\s*$/.test(seg)) return [CLE_TROU];
  const mots = cible ? MOTS_CONNUS : MOTS_ACTIFS;
  const cles: string[] = [];
  let reste = seg;
  for (;;) {
    reste = reste.replace(SANS_SON, "");
    if (!reste) return cles;
    const mot = mots.find(
      (m) => m.re.test(reste) && (!m.entre || entreDeuxNombres) && (!m.avantNombre || (avantNombre && cles.length === 0)),
    );
    if (!mot) return null;
    cles.push(mot.cle);
    reste = reste.replace(mot.re, "");
  }
}

/** Cle du morceau « virgule » des nombres decimaux (son a fabriquer). */
export const CLE_VIRGULE = "frag:virgule";

// « 4,38 » -> num:4, frag:virgule, num:38 ; « 2,02 » -> num:2, frag:virgule,
// num:0, num:2 (chaque zero de tete est dit).
export function decimalEnCles(texte: string): string[] {
  const [ent, dec] = texte.split(",");
  const cles: string[] = [];
  const pousserNombre = (n: number) => {
    const sous = nombreEnCles(n);
    cles.push(...(sous.length ? sous : [`num:${n}`]));
  };
  pousserNombre(parseInt(ent, 10));
  cles.push(CLE_VIRGULE);
  const zeros = /^0*/.exec(dec)![0].length;
  for (let i = 0; i < Math.min(zeros, dec.length); i++) cles.push("num:0");
  if (zeros < dec.length) pousserNombre(parseInt(dec.slice(zeros), 10));
  return cles;
}

// Decompose un entier 0..10000 en cles de clips (miroir de decomposer()).
export function nombreEnCles(n: number): string[] {
  if (!Number.isInteger(n) || n < 0 || n > MAX_NOMBRE) return [];
  if (n < 1000) return [`num:${n}`];
  const milliers = Math.floor(n / 1000) * 1000;
  const reste = n % 1000;
  return reste ? [`num:${milliers}`, `num:${reste}`] : [`num:${milliers}`];
}

// Transforme un enonce de calcul en sequence de cles de clips, dans l'ordre de
// lecture. Les jetons non reconnus (mots, ponctuation) sont ignores : le lecteur
// saute silencieusement toute cle absente du manifest (l'app marche sans voix).
export function enonceEnCles(prompt: string): string[] {
  return analyserEnonce(prompt).cles;
}

/** Cles de l'enonce et lecture complete ou non UNE FOIS les briques en attente
 *  (BRIQUES_EN_ATTENTE) en ligne : sert a lister les morceaux a fabriquer. */
export function enonceEnClesCible(prompt: string): { cles: string[]; toutCouvert: boolean } {
  return analyserEnonce(prompt, true);
}

/**
 * Vrai si l'assemblage lit TOUS les mots de l'enonce (aucun mot saute). Faux pour
 * les enonces rediges lus en « nombres seuls » (chantier sons, voir
 * .livrables-phase3/retours-iris/SONS-A-FAIRE.md).
 */
export function enonceLuEnEntier(prompt: string): boolean {
  return analyserEnonce(prompt).toutCouvert;
}

function analyserEnonce(prompt: string, cible = false): { cles: string[]; toutCouvert: boolean } {
  if (!prompt) return { cles: [], toutCouvert: true };
  const cles: string[] = [];

  // amorce verbale eventuelle en tete (son texte n'est pas relu ensuite)
  let debut = prompt.length - prompt.trimStart().length;
  for (const [re, cle] of AMORCES) {
    const am = re.exec(prompt.trim());
    if (am) {
      cles.push(cle);
      debut += am[0].length;
      break;
    }
  }
  // Bout de texte en attente (entre le jeton precedent et le suivant) : lu a
  // l'arrivee du jeton suivant (ou en fin d'enonce) s'il est entierement couvert.
  // Les mots ne sont ajoutes que si TOUT l'enonce est couvert (enonce court :
  // « Combien de fois 5 dans 35 ? », « 17 cm = ? mm », « 12 h 30 ») ; un probleme
  // redige garde la lecture d'avant (chantier « nombres seuls », sons a faire).
  const sansMots: string[] = [];
  let toutCouvert = true;
  let dernierEstNombre = false;
  let dernierEstOp = false;
  const lireSegment = (fin: number, suivantEstNombre: boolean, suivantEstOp = false) => {
    if (fin > debut) {
      const couvert = couvrirSegment(
        prompt.slice(debut, fin),
        dernierEstNombre && suivantEstNombre,
        suivantEstNombre,
        dernierEstOp && suivantEstOp,
        cible,
      );
      if (couvert) cles.push(...couvert);
      else toutCouvert = false;
    }
  };
  const pousser = (...k: string[]) => {
    cles.push(...k);
    sansMots.push(...k);
  };
  if (cles.length) sansMots.push(cles[0]); // amorce

  // jetons : nombres entiers (en tolerant les separateurs de milliers que fmt()
  // insere : « 1 234 », « 12 500 » avec espace U+0020, insecable U+00A0 ou fin
  // U+202F) et glyphes d'operateur.
  // On capture la POSITION de chaque jeton pour decider si un glyphe est un vrai
  // operateur arithmetique (colle a un chiffre) ou un simple trait d'union de mot.
  // Nombre DECIMAL (« 4,38 ») : lu « quatre virgule trente-huit » (zeros de tete
  // de la partie decimale dits un par un : « 2,02 » -> deux virgule zero deux).
  // Avant le 08/12 la virgule etait sautee (« quatre trente-huit » = un AUTRE
  // nombre). Tant que la brique frag:virgule n'existe pas dans le manifeste, la
  // phrase est non jouable (bouton grise, jamais un nombre faux) ; elle sera lue
  // des que le son sera fabrique (SONS-A-FAIRE.md).
  const re = /\d{1,3}(?:[\u0020\u00a0\u202f]\d{3})+|\d+,\d+|\d+|[+\-−×÷*/=]/g;
  const SEP = /[\u0020\u00a0\u202f]/;
  const estChiffre = (c: string | undefined) => !!c && c >= "0" && c <= "9";
  // vrai si le caractere non-espace le plus proche AVANT (dir -1) ou APRES (dir
  // +1) l'index donne est un chiffre.
  const chiffreVoisin = (s: string, from: number, dir: 1 | -1): boolean => {
    let i = from;
    while (i >= 0 && i < s.length && SEP.test(s[i])) i += dir;
    return estChiffre(s[i]);
  };
  let m: RegExpExecArray | null;
  re.lastIndex = debut;
  while ((m = re.exec(prompt)) !== null) {
    const j = m[0];
    if (/\d/.test(j)) {
      lireSegment(m.index, true);
      debut = re.lastIndex;
      dernierEstNombre = true;
      dernierEstOp = false;
      if (j.includes(",")) {
        pousser(...decimalEnCles(j));
        continue;
      }
      const n = parseInt(j.replace(/[\u0020\u00a0\u202f]/g, ""), 10);
      const sousCles = nombreEnCles(n);
      // Un nombre hors catalogue (> MAX_NOMBRE) n'a pas de brique. On NE l'omet
      // PAS : on pousse une cle volontairement absente du manifest, pour que la
      // phrase entiere devienne non jouable (bouton grise) plutot que de lire
      // l'operateur sans son nombre (bug prod du 27/10 : la voix disait « moins »
      // sans les nombres sur un ancien catalogue incomplet).
      pousser(...(sousCles.length ? sousCles : [`num:${n}`]));
    } else {
      const op = OP_GLYPHS[j];
      if (!op) continue;
      // Un glyphe n'est un operateur que s'il touche un chiffre (a gauche OU a
      // droite). Sinon c'est de la ponctuation / un trait d'union de mot : on
      // l'ignore, pour ne jamais lire un operateur isole dans une phrase en prose
      // (enonce EMC, conjugaison...). Bug prod du 27/10 : « Que fais-tu ? » lisait
      // « moins » a cause du trait d'union de « fais-tu ».
      if (chiffreVoisin(prompt, m.index - 1, -1) || chiffreVoisin(prompt, re.lastIndex, 1)) {
        lireSegment(m.index, false, true);
        debut = re.lastIndex;
        dernierEstNombre = false;
        dernierEstOp = true;
        pousser(op);
      }
    }
  }
  lireSegment(prompt.length, false);
  return toutCouvert ? { cles, toutCouvert } : { cles: sansMots, toutCouvert };
}

// --- Lecture des CORRECTIONS par ASSEMBLAGE de briques --------------------
// Une correction de maths ("Je pars du plus grand, 7, et j'ajoute 2, ca fait
// 9.") se lit en assemblant des briques : fragments de phrase REUTILISABLES
// (frag:*), nombres (num:*) et operateurs (op:*). On evite ainsi d'attendre un
// clip entier par calcul : seuls les quelques fragments fixes sont a generer,
// les nombres 0..10000 existant deja.
//
// Regle d'or identique au reste de la voix : la sequence n'est JOUABLE que si
// TOUTES ses briques existent (cf. sequenceJouable) -> sinon repli sur le clip
// prose entier, sinon rien. JAMAIS de lecture partielle. Pour la garantir, tout
// element non restituable par des briques (decimale « 2,5 », nombre > 10000,
// comparateur « < » « > » « ≈ » sans brique) pousse une cle VOLONTAIREMENT
// absente du manifest, ce qui rend la phrase entiere non jouable en briques.

const FRAG_BORDS = /^[\s.,;:!?()«»"“”„'’\-–—…]+|[\s.,;:!?()«»"“”„'’\-–—…]+$/g;

// Nettoie un fragment de phrase : retire la ponctuation/espaces de BORD (la
// ponctuation interne, apostrophes et traits d'union de mots sont conserves).
export function nettoyerFragment(raw: string): string {
  return raw.replace(FRAG_BORDS, "").replace(/\s+/g, " ").trim();
}

// Cle logique stable d'un fragment : minuscule, sans accent, non-alphanum -> "-".
// Identique des deux cotes (mesure de couverture + lecteur runtime) : c'est le
// SEUL contrat avec la generation, qui range le clip sous cette meme cle.
export function slugFragment(f: string): string {
  return f
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// glyphes arithmetiques rencontres dans les corrections (sur-ensemble des
// operateurs d'enonce : ajoute les comparateurs, qui n'ont pas de brique).
const CORR_GLYPHS = /[+\-−×÷*/=<>]|≈/;

interface ScanCorrection {
  cles: string[];
  frags: { cle: string; texte: string }[];
}

function scanCorrection(texte: string): ScanCorrection {
  const cles: string[] = [];
  const frags: { cle: string; texte: string }[] = [];
  if (!texte) return { cles, frags };
  // nombres (milliers « 1 234 » / decimales « 2,5 » / entiers) puis glyphes.
  const re = /\d{1,3}(?:[   ]\d{3})+|\d+[.,]\d+|\d+|[+\-−×÷*/=<>]|≈/g;
  const SEP = /[   ]/;
  const estChiffre = (c: string | undefined) => !!c && c >= "0" && c <= "9";
  const chiffreVoisin = (s: string, from: number, dir: 1 | -1): boolean => {
    let i = from;
    while (i >= 0 && i < s.length && SEP.test(s[i])) i += dir;
    return estChiffre(s[i]);
  };
  const pousserFrag = (raw: string) => {
    const f = nettoyerFragment(raw);
    if (!f) return; // ponctuation pure : aucun son, aucune brique necessaire
    const slug = slugFragment(f);
    if (!slug) {
      cles.push("frag:_symbole"); // symbole sans mot (« € », « % ») : pas de brique -> non jouable
      return;
    }
    const cle = `frag:${slug}`;
    cles.push(cle);
    frags.push({ cle, texte: f });
  };
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(texte)) !== null) {
    const j = m[0];
    if (/^\d/.test(j)) {
      pousserFrag(texte.slice(last, m.index));
      last = re.lastIndex;
      if (/[.,]/.test(j)) {
        cles.push("num:_decimal"); // decimale : aucune brique -> phrase non jouable
      } else {
        const n = parseInt(j.replace(/[   ]/g, ""), 10);
        const sous = nombreEnCles(n);
        cles.push(...(sous.length ? sous : [`num:${n}`])); // > MAX_NOMBRE -> cle absente
      }
    } else if (CORR_GLYPHS.test(j)) {
      // Un glyphe n'est arithmetique que s'il touche un chiffre ; sinon c'est un
      // trait d'union de mot ou de la ponctuation : on le LAISSE dans le fragment
      // (bug prod du 27/10 : « fais-tu » lu « moins »).
      if (!(chiffreVoisin(texte, m.index - 1, -1) || chiffreVoisin(texte, re.lastIndex, 1))) {
        continue;
      }
      pousserFrag(texte.slice(last, m.index));
      last = re.lastIndex;
      cles.push(OP_GLYPHS[j] ?? "op:_sans_brique"); // < > ≈ : pas de brique -> non jouable
    }
  }
  pousserFrag(texte.slice(last));
  return { cles, frags };
}

// Sequence de briques pour lire une CORRECTION (ou une phrase de lecon avec des
// nombres). Jouable seulement si toutes les briques existent (cf. ci-dessus).
export function correctionEnCles(texte: string): string[] {
  return scanCorrection(texte).cles;
}

// Fragments de phrase (frag:*) d'une correction, avec leur texte a generer, dans
// l'ordre de lecture. Sert a lister les briques de phrase a produire.
export function fragmentsDeCorrection(texte: string): { cle: string; texte: string }[] {
  return scanCorrection(texte).frags;
}
