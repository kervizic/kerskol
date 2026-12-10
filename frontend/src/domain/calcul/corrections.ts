// CORRECTIONS EXPLIQUEES des exercices de maths (texte AFFICHE apres une erreur,
// et lu tel quel par la voix « parole V2 » : signes dits en lettres, une phrase
// = une etape). Demande de Manu (03/12) : chaque correction dit d'abord POURQUOI
// (l'idee, avec les mots de l'ecole : dizaines, double, moitie, retenue...),
// puis les etapes (une phrase par etape), puis la conclusion « Donc ... ».
//
// Regles d'ecriture (testees dans corrections.test.ts) :
// - phrases courtes, vocabulaire d'un enfant de 8 ans, ton bienveillant ;
// - EXACT pour toutes les valeurs que les generateurs peuvent produire
//   (pas de retenue, zero, reste nul, egalite, 1 au singulier...) ;
// - jamais « on ajoute un zero » ni « un zero a la place des unites » : on dit
//   « 55 × 10, c'est 55 dizaines. 55 dizaines et 0 unité, ça s'écrit 550. » ;
// - au plus UN signe « = » par phrase (la voix lit chaque phrase comme une
//   etape) ; jamais « car X = Y » dans une phrase qui a deja un « = ».
//
// Fonctions PURES : aucun tirage ici, les generateurs passent les valeurs.

// --------------------------------------------------------------------------
// Mots de numeration (singulier pour 0 et 1, comme a l'ecole : « 0 dizaine »).
// --------------------------------------------------------------------------
const RANGS: { s: string; p: string }[] = [
  { s: "unité", p: "unités" },
  { s: "dizaine", p: "dizaines" },
  { s: "centaine", p: "centaines" },
  { s: "millier", p: "milliers" },
  { s: "dizaine de milliers", p: "dizaines de milliers" },
  { s: "centaine de milliers", p: "centaines de milliers" },
  { s: "million", p: "millions" },
  { s: "dizaine de millions", p: "dizaines de millions" },
  { s: "centaine de millions", p: "centaines de millions" },
  { s: "milliard", p: "milliards" },
];

/** Nombre + nom accorde (« 1 dizaine », « 0 unité », « 12 dizaines »). */
export function qte(n: number, s: string, p = `${s}s`, nf: (x: number) => string = String): string {
  return `${nf(n)} ${n < 2 ? s : p}`;
}
/** Quantite d'un rang (0 = unites, 1 = dizaines...). */
export function rang(n: number, r: number): string {
  return qte(n, RANGS[r].s, RANGS[r].p);
}
function nomRang(r: number, pluriel = true): string {
  return pluriel ? RANGS[r].p : RANGS[r].s;
}
function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
/** « 55 dizaines et 0 unité » / « 7 centaines, 0 dizaine et 0 unité » : un
 *  nombre rond dit rang par rang (formulation validee par Manu le 03/12, a la
 *  place de « on ecrit un zero a la place des unites »). Milliers et au-dela :
 *  rang seul (on ne rallonge pas). Majuscule initiale. */
function rangRond(q: number, r: number): string {
  if (r === 1) return `${cap(rang(q, 1))} et 0 unité`;
  if (r === 2) return `${cap(rang(q, 2))}, 0 dizaine et 0 unité`;
  return cap(rang(q, r));
}
function chiffres(n: number): number[] {
  return String(n).split("").map(Number);
}
const ID = (n: number) => String(n);

// --------------------------------------------------------------------------
// Tables de multiplication
// --------------------------------------------------------------------------
/** Strategie par table (2 double, 4 double du double, 5 moitie de 10 fois...). */
export function correctionTable(t: number, f: number): string {
  const p = t * f;
  const donc = `Donc ${t} × ${f} = ${p}.`;
  switch (t) {
    case 2:
      return `2 × ${f}, c'est le double de ${f}. On double : ${f} + ${f} = ${p}. ${donc}`;
    case 3:
      return `3 × ${f}, c'est 2 fois ${f}, et encore 1 fois ${f}. 2 × ${f} = ${2 * f}. ${2 * f} + ${f} = ${p}. ${donc}`;
    case 4:
      return `4 × ${f}, c'est le double du double de ${f}. On double une fois : ${f} + ${f} = ${2 * f}. On double encore : ${2 * f} + ${2 * f} = ${p}. ${donc}`;
    case 5:
      return `5 × ${f}, c'est la moitié de 10 × ${f}, car 5 est la moitié de 10. 10 × ${f} = ${10 * f}. La moitié de ${10 * f}, c'est ${p}. ${donc}`;
    case 6:
      return `6 × ${f}, c'est le double de 3 × ${f}. 3 × ${f} = ${3 * f}. On double : ${3 * f} + ${3 * f} = ${p}. ${donc}`;
    case 7:
      return `7 × ${f}, c'est 5 fois ${f}, et encore 2 fois ${f}. 5 × ${f} = ${5 * f}. 2 × ${f} = ${2 * f}. ${5 * f} + ${2 * f} = ${p}. ${donc}`;
    case 8:
      return `8 × ${f}, c'est le double de 4 × ${f}. 4 × ${f} = ${4 * f}. On double : ${4 * f} + ${4 * f} = ${p}. ${donc}`;
    case 9:
      return `9 × ${f}, c'est 10 fois ${f}, moins 1 fois ${f}. 10 × ${f} = ${10 * f}. ${10 * f} − ${f} = ${p}. ${donc}`;
    default:
      return `${t} × ${f} = ${p}.`;
  }
}

/** « Combien de fois t dans p ? » (textes v3, lot 1) : jusqu'a 6 fois, on
 *  compte de t en t (geste que l'enfant refait) ; au-dela, on cherche p dans la
 *  table de t. */
export function correctionCombienDeFois(t: number, f: number): string {
  const p = t * f;
  const donc = `Donc il y a ${f} fois ${t} dans ${p}.`;
  if (f === 1) return `On compte de ${t} en ${t} jusqu'à ${p} : on y arrive tout de suite. On a compté 1 fois. ${donc}`;
  if (f <= 6) {
    const liste = Array.from({ length: f }, (_, i) => t * (i + 1)).join(", ");
    return `On compte de ${t} en ${t} jusqu'à ${p} : ${liste}. On a compté ${f} fois. ${donc}`;
  }
  return `${p}, c'est dans la table de ${t} : ${t} × ${f} = ${p}. ${donc}`;
}

/** « f × … = p » : la reponse est t (table connue), l'ordre ne compte pas. */
export function correctionCommutativite(t: number, f: number): string {
  const p = t * f;
  if (t === f) return correctionTable(t, f);
  return `On peut changer l'ordre dans une multiplication : ${f} × ${t}, c'est pareil que ${t} × ${f}. ${t} × ${f} = ${p}. Donc ${f} × ${t} = ${p}.`;
}

/** Derives des tables : 70 × 8 (ligne) ou 7 × 80 (colonne). */
export function correctionTableDizaines(t: number, f: number, sens: "ligne" | "colonne"): string {
  const tf = t * f;
  const ans = tf * 10;
  if (sens === "ligne") {
    const a = t * 10;
    return `${a}, c'est ${rang(t, 1)}. ${a} × ${f}, c'est ${f} fois ${rang(t, 1)}. ${t} × ${f} = ${tf} : ça fait ${rang(tf, 1)}. ${rangRond(tf, 1)}, ça s'écrit ${ans}. Donc ${a} × ${f} = ${ans}.`;
  }
  const b = f * 10;
  return `${b}, c'est ${rang(f, 1)}. ${t} × ${b}, c'est ${t} fois ${rang(f, 1)}. ${t} × ${f} = ${tf} : ça fait ${rang(tf, 1)}. ${rangRond(tf, 1)}, ça s'écrit ${ans}. Donc ${t} × ${b} = ${ans}.`;
}

// --------------------------------------------------------------------------
// × 10, × 100, × 20, × 50 (formulation validee par Manu le 03/12)
// --------------------------------------------------------------------------
export function correctionMulFacteur(a: number, f: number): string {
  const ans = a * f;
  if (f === 10)
    return `${a} × 10, c'est ${rang(a, 1)}. ${rangRond(a, 1)}, ça s'écrit ${ans}. Donc ${a} × 10 = ${ans}.`;
  if (f === 100)
    return `${a} × 100, c'est ${rang(a, 2)}. ${rangRond(a, 2)}, ça s'écrit ${ans}. Donc ${a} × 100 = ${ans}.`;
  if (f === 20)
    return `${a} × 20, c'est le double de ${a} × 10, car 20, c'est 2 fois 10. ${a} × 10 = ${a * 10}. On double : ${a * 10} + ${a * 10} = ${ans}. Donc ${a} × 20 = ${ans}.`;
  if (f === 50)
    return `${a} × 50, c'est la moitié de ${a} × 100, car 50, c'est la moitié de 100. ${a} × 100 = ${a * 100}. La moitié de ${a * 100}, c'est ${ans}. Donc ${a} × 50 = ${ans}.`;
  return `${a} × ${f} = ${ans}.`;
}

// --------------------------------------------------------------------------
// Doubles, moities, additions de calcul mental
// --------------------------------------------------------------------------
/** Double (textes v3, lot 1) : petit nombre ou nombre rond, on ajoute le
 *  nombre a lui-meme ; sinon on double les dizaines, puis les unites. */
export function correctionDouble(n: number, nf: (x: number) => string = ID): string {
  const d = 2 * n;
  const debut = `Le double de ${nf(n)}, c'est ${nf(n)} + ${nf(n)}.`;
  const donc = `Donc le double de ${nf(n)}, c'est ${nf(d)}.`;
  if (n < 10 || n % 10 === 0) return `Le double de ${nf(n)}, c'est 2 fois ${nf(n)} : ${nf(n)} + ${nf(n)} = ${nf(d)}. ${donc}`;
  const D = n - (n % 10);
  const U = n % 10;
  return [
    debut,
    `On double les dizaines : le double de ${nf(D)}, c'est ${nf(2 * D)}.`,
    `On double les unités : le double de ${U}, c'est ${2 * U}.`,
    `${nf(2 * D)} + ${2 * U} = ${nf(d)}.`,
    donc,
  ].join(" ");
}

/** Moitie (textes v3, lot 1) : jusqu'a 20, l'image du partage ; au-dela, on
 *  coupe le nombre en morceaux dont la moitie se voit (dizaines paires, 10,
 *  unites). n est toujours pair. */
export function correctionMoitie(n: number): string {
  const h = n / 2;
  const donc = `Donc la moitié de ${n}, c'est ${h}.`;
  if (n <= 20)
    return `La moitié de ${n}, c'est partager ${n} en 2 parts égales, comme ${n} bonbons pour 2 enfants. Chacun en a ${h}, car ${h} + ${h} = ${n}. ${donc}`;
  const k = Math.floor(n / 10);
  const U = n % 10;
  if (U === 0 && k % 2 === 0)
    return `${n}, c'est ${rang(k, 1)}. La moitié de ${rang(k, 1)}, c'est ${rang(k / 2, 1)}. ${cap(rang(k / 2, 1))}, ça s'écrit ${h}. ${donc}`;
  // morceaux : (dizaines, unites), ou (dizaines paires, 10) pour un nombre rond
  // a nombre impair de dizaines (30, 50, 70, 90).
  const [a, b] = U === 0 ? [n - 10, 10] : [n - U, U];
  return `${n}, c'est ${a} et ${b}. La moitié de ${a}, c'est ${a / 2}. La moitié de ${b}, c'est ${b / 2}. ${a / 2} + ${b / 2} = ${h}. ${donc}`;
}

/** a + a (double) ou a + (a + 1) (presque double). */
export function correctionDoublePresque(a: number, b: number): string {
  const ans = a + b;
  if (a === b)
    return `${a} + ${a}, c'est le double de ${a}, qui fait ${2 * a}. Donc ${a} + ${a} = ${ans}.`;
  const [p, g] = a < b ? [a, b] : [b, a];
  if (g !== p + 1) return correctionPlusGrand(a, b);
  return `${a} + ${b}, c'est presque un double, car ${g}, c'est ${p} + 1. Le double de ${p}, c'est ${2 * p}. Puis on ajoute 1 : ${2 * p} + 1 = ${ans}. Donc ${a} + ${b} = ${ans}.`;
}

/** Addition simple : on part du plus grand. */
export function correctionPlusGrand(a: number, b: number): string {
  if (a === b) return correctionDoublePresque(a, b);
  const M = Math.max(a, b);
  const m = Math.min(a, b);
  const ans = a + b;
  return `Je pars du plus grand nombre, ${M}, car il reste moins à compter. J'avance de ${m} : j'arrive à ${ans}. Donc ${a} + ${b} = ${ans}.`;
}

/** Passage par 10 (a + b avec a + b > 10). */
export function correctionPassage10(a: number, b: number): string {
  const ans = a + b;
  if (a >= 10 || ans <= 10) {
    if (ans === 10) return `Pour aller de ${a} à 10, il faut ${b}. Donc ${a} + ${b} = 10.`;
    return correctionPlusGrand(a, b);
  }
  const p10 = 10 - a;
  const r = b - p10;
  return `Je passe par 10. À ${a}, il manque ${p10} pour faire 10. Je coupe ${b} en ${p10} et ${r}. ${a} + ${p10} = 10. 10 + ${r} = ${ans}. Donc ${a} + ${b} = ${ans}.`;
}

/** Terme manquant : c + … = s (gauche) ou … + c = s. */
export function correctionTermeManquant(c: number, s: number, gauche: boolean): string {
  const a = s - c;
  const eq = gauche ? `${c} + ${a} = ${s}` : `${a} + ${c} = ${s}`;
  return `On cherche ce qu'il faut ajouter à ${c} pour faire ${s}. Pour le trouver, on enlève ${c} à ${s} : ${s} − ${c} = ${a}. Donc ${eq}.`;
}

/** a ± b ou b est un nombre de dizaines (sans retenue). */
export function correctionDizainesEntieres(a: number, b: number, add: boolean): string {
  const k = b / 10;
  const da = Math.floor(a / 10);
  const u = a % 10;
  const dr = add ? da + k : da - k;
  const ans = add ? a + b : a - b;
  const s = add ? "+" : "−";
  const parts = [
    `${b}, c'est ${rang(k, 1)}.`,
    u > 0 ? `${a}, c'est ${rang(da, 1)} et ${rang(u, 0)}.` : `${a}, c'est ${rang(da, 1)}.`,
    `On ${add ? "ajoute" : "enlève"} les dizaines : ${da} ${s} ${k} = ${dr}.`,
  ];
  if (u > 0) parts.push("Les unités ne changent pas.");
  parts.push(`Donc ${a} ${s} ${b} = ${ans}.`);
  return parts.join(" ");
}

/** + 9, + 19, − 9 : on passe par la dizaine. */
export function correctionProcheDizaine(a: number, ajout: number): string {
  if (ajout === 9 || ajout === 19) {
    const rond = ajout + 1;
    return `${ajout}, c'est 1 de moins que ${rond} : on ajoute ${rond}, puis on enlève 1, car on en a ajouté 1 de trop. ${a} + ${rond} = ${a + rond}. ${a + rond} − 1 = ${a + ajout}. Donc ${a} + ${ajout} = ${a + ajout}.`;
  }
  const abs = Math.abs(ajout);
  const rond = abs + 1;
  return `${abs}, c'est 1 de moins que ${rond} : on enlève ${rond}, puis on remet 1, car on en a enlevé 1 de trop. ${a} − ${rond} = ${a - rond}. ${a - rond} + 1 = ${a - abs}. Donc ${a} − ${abs} = ${a - abs}.`;
}

/** Ordre de grandeur : arrondi a la dizaine la plus proche. */
export function correctionOrdreGrandeur(a: number, b: number, add: boolean): string {
  const r10 = (n: number) => Math.round(n / 10) * 10;
  const ra = r10(a);
  const rb = r10(b);
  const s = add ? "+" : "−";
  const ans = add ? ra + rb : ra - rb;
  const arrondi = (x: number, r: number): string => {
    if (x % 10 === 0) return `${x} se termine par 0 : on le garde.`;
    if (x % 10 === 5) return `${x} est juste au milieu entre ${r - 10} et ${r} : on arrondit au-dessus, à ${r}.`;
    return `${x} est proche de ${r}.`;
  };
  return [
    "On arrondit chaque nombre à la dizaine la plus proche.",
    arrondi(a, ra),
    arrondi(b, rb),
    `${ra} ${s} ${rb} = ${ans}.`,
    `Donc ${a} ${s} ${b} est proche de ${ans}.`,
  ].join(" ");
}

// --------------------------------------------------------------------------
// Complements
// --------------------------------------------------------------------------
/** Sauts : de n a la dizaine (ou centaine) suivante, puis jusqu'a la cible. */
function sautsComplement(n: number, cible: number, pas: number): string[] {
  const a = cible - n;
  const nomPas = pas === 100 ? "centaine" : "dizaine";
  const nxt = Math.ceil(n / pas) * pas;
  if (pas < 10 || n % pas === 0 || nxt >= cible) return [`De ${n} à ${cible}, il manque ${a}.`];
  return [
    `On avance d'abord jusqu'à la ${nomPas} suivante, ${nxt}.`,
    `De ${n} à ${nxt}, il manque ${nxt - n}.`,
    `De ${nxt} à ${cible}, il manque ${cible - nxt}.`,
    `${nxt - n} + ${cible - nxt} = ${a}.`,
  ];
}

/** Complement a 10, 100 ou 1000 (« n + … = cible »). */
export function correctionComplementCible(n: number, cible: number): string {
  const a = cible - n;
  const donc = `Donc ${n} + ${a} = ${cible}.`;
  if (cible === 10)
    return `Pense à tes 10 doigts. ${qte(n, "doigt")} ${n < 2 ? "est levé" : "sont levés"}. Il reste ${qte(a, "doigt")} ${a < 2 ? "baissé" : "baissés"}. Donc ${n} + ${a} = 10 : il manque ${a}.`;
  if (cible === 100 || cible === 1000) {
    const pas = cible / 10;
    const r = pas === 10 ? 1 : 2;
    if (n % pas === 0) {
      const k = n / pas;
      return `${n}, c'est ${rang(k, r)}, et ${cible}, c'est ${rang(10, r)}. Il manque ${rang(10 - k, r)}, c'est ${a}. ${donc}`;
    }
    const intro = `On cherche ce qui manque pour aller de ${n} à ${cible}.`;
    // un seul saut (93 -> 100, 950 -> 1000) : on finit la dizaine / centaine,
    // au lieu de redire « de 93 a 100, il manque 7 » juste apres l'intro.
    if (Math.ceil(n / pas) * pas >= cible)
      return `${intro} Il suffit de finir la ${pas === 100 ? "centaine" : "dizaine"} : ${n % pas} + ${a} = ${pas}. ${donc}`;
    return [intro, ...sautsComplement(n, cible, pas), donc].join(" ");
  }
  return `On cherche ce qui manque pour aller de ${n} à ${cible}. ${cible} − ${n} = ${a}. ${donc}`;
}

/** Complement a la dizaine / centaine / millier juste au-dessus. */
export function correctionComplementRang(n: number, target: number, step: number): string {
  const a = target - n;
  const nom = step === 1000 ? "millier" : step === 100 ? "centaine" : "dizaine";
  const art = step === 1000 ? "Le" : "La";
  return [
    `${art} ${nom} juste au-dessus de ${n}, c'est ${target}.`,
    ...sautsComplement(n, target, step / 10),
    `Donc ${n} + ${a} = ${target}.`,
  ].join(" ");
}

// --------------------------------------------------------------------------
// Division
// --------------------------------------------------------------------------
/** ÷ 10 / ÷ 100 « en billets » (textes v3, lot 1, variante 1 recommandee) :
 *  la somme est changee en billets de 10 € ou de 100 €. Jamais « on enleve un
 *  zero » ni « entieres ». n est un multiple de d. */
function correctionBillets(n: number, d: 10 | 100): string {
  const q = n / d;
  const r = d === 100 ? 2 : 1;
  return `Avec ${n} €, combien de billets de ${d} € ? ${n}, c'est ${rangRond(q, r).replace(/^./, (c) => c.toLowerCase())}. Chaque ${nomRang(r, false)} fait un billet de ${d} €. Ça fait ${qte(q, "billet")}. Donc ${n} ÷ ${d} = ${q}.`;
}

export function correctionDivisionExacte(n: number, d: number): string {
  const q = n / d;
  if ((d === 10 || d === 100) && n % d === 0) return correctionBillets(n, d);
  return `Pour calculer ${n} ÷ ${d}, on cherche combien de fois ${d} il y a dans ${n}. ${d} × ${q} = ${n}. Donc ${n} ÷ ${d} = ${q}.`;
}

/** Division avec reste (calcul mental et division posee). */
export function correctionDivisionReste(n: number, d: number): string {
  const q = Math.floor(n / d);
  const r = n % d;
  const p = d * q;
  if (d === 10 || d === 100) {
    // Billets de 10 € / 100 € (textes v3, lot 1) : le quotient se lit dans le
    // nombre, il n'est plus devine par essais.
    const rg = d === 100 ? 2 : 1;
    if (q === 0)
      return `Avec ${n} €, on ne peut pas faire un billet de ${d} € : ${n} est plus petit que ${d}. Donc ${n} ÷ ${d} = 0, et il reste ${n}.`;
    if (r === 0) return `${correctionBillets(n, d).slice(0, -1)}, et il reste 0.`;
    return `Avec ${n} €, combien de billets de ${d} € ? ${n}, c'est ${rang(q, rg)} et ${rang(r, 0)}. ${cap(rang(q, rg))}, ça fait ${qte(q, "billet")} de ${d} €. Il reste ${r} € : pas assez pour un billet de plus. Donc ${n} ÷ ${d} = ${q}, et il reste ${r}.`;
  }
  const idee = `On cherche combien de fois ${d} il y a dans ${n}.`;
  if (q === 0)
    return `${idee} ${d} est plus grand que ${n} : il n'y est pas une seule fois. Donc ${n} ÷ ${d} = 0, et il reste ${n}.`;
  if (r === 0) return `${idee} ${d} × ${q} = ${n} : ça tombe juste. Donc ${n} ÷ ${d} = ${q}, et il reste 0.`;
  return `${idee} ${d} × ${q} = ${p} : ça ne dépasse pas ${n}. ${d} × ${q + 1} = ${p + d} : c'est trop. Il reste ${n} − ${p} = ${r}. Donc ${n} ÷ ${d} = ${q}, et il reste ${r}.`;
}

// --------------------------------------------------------------------------
// Operations posees (colonnes)
// --------------------------------------------------------------------------
/** Addition posee (2 ou 3 termes), retenue expliquee a la premiere fois. */
export function correctionAdditionPosee(terms: number[]): string {
  const answer = terms.reduce((s, t) => s + t, 0);
  const maxLen = Math.max(...terms.map((t) => String(t).length));
  const parts: string[] = ["On additionne colonne par colonne, en commençant par les unités."];
  let carry = 0;
  let expliquee = false;
  for (let col = 0; col < maxLen; col++) {
    const place = Math.pow(10, col);
    const ds = terms.map((t) => Math.floor(t / place) % 10);
    const somme = ds.reduce((s, d) => s + d, 0) + carry;
    const pose = somme % 10;
    const ret = Math.floor(somme / 10);
    parts.push(`${cap(nomRang(col))} : ${ds.join(" + ")}${carry > 0 ? ` + ${carry} de retenue` : ""} = ${somme}.`);
    if (ret > 0 && !expliquee) {
      parts.push(`${somme} ${nomRang(col)}, c'est ${rang(ret, col + 1)} et ${rang(pose, col)} : je pose ${pose} et je retiens ${ret}.`);
      expliquee = true;
    } else if (ret > 0) {
      parts.push(`Je pose ${pose} et je retiens ${rang(ret, col + 1)}.`);
    } else {
      parts.push(`Je pose ${pose}.`);
    }
    carry = ret;
  }
  if (carry > 0) parts.push(`Il reste ${rang(carry, maxLen)} de retenue : je l'écris à gauche.`);
  parts.push(`Donc ${terms.join(" + ")} = ${answer}.`);
  return parts.join(" ");
}

/** Soustraction posee, methode par echange (« j'echange 1 dizaine contre 10 unites »). */
export function correctionSoustractionPosee(a: number, b: number): string {
  const top = chiffres(a).reverse();
  const bot = chiffres(b).reverse();
  const orig = [...top];
  const parts: string[] = ["On soustrait colonne par colonne, en commençant par les unités."];
  for (let i = 0; i < top.length; i++) {
    const nom = cap(nomRang(i));
    const bi = i < bot.length ? bot[i] : null;
    if (bi === null) {
      if (i === top.length - 1 && top[i] === 0) continue; // chiffre de tete devenu 0
      parts.push(`${nom} : rien à enlever, je pose ${top[i]}.`);
      continue;
    }
    if (top[i] < bi) {
      let j = i + 1;
      while (top[j] === 0) j++;
      parts.push(`${nom} : je ne peux pas enlever ${bi} à ${top[i]}.`);
      const echanges: string[] = [];
      for (let k = j; k > i; k--) echanges.push(`1 ${nomRang(k, false)} contre 10 ${nomRang(k - 1)}`);
      parts.push(
        j === i + 1
          ? `J'échange ${echanges[0]}.`
          : `Il n'y a pas de ${nomRang(i + 1, false)} en haut : j'échange ${echanges.join(", puis ")}.`,
      );
      top[j] -= 1;
      for (let k = i + 1; k < j; k++) top[k] = 9;
      top[i] += 10;
      parts.push(`${top[i]} − ${bi} = ${top[i] - bi}.`);
      continue;
    }
    if (top[i] !== orig[i]) parts.push(`${nom} : il reste ${top[i]} en haut. ${top[i]} − ${bi} = ${top[i] - bi}.`);
    else parts.push(`${nom} : ${top[i]} − ${bi} = ${top[i] - bi}.`);
  }
  parts.push(`Donc ${a} − ${b} = ${a - b}.`);
  return parts.join(" ");
}

/** Multiplication posee par un nombre a 1 chiffre. */
export function correctionMultiplicationPosee(a: number, b: number): string {
  const da = chiffres(a).reverse();
  const parts: string[] = [`On multiplie chaque chiffre de ${a} par ${b}, en commençant par les unités.`];
  let carry = 0;
  let expliquee = false;
  for (let i = 0; i < da.length; i++) {
    const prod = da[i] * b;
    const tot = prod + carry;
    const pose = tot % 10;
    const ret = Math.floor(tot / 10);
    parts.push(`${cap(nomRang(i))} : ${b} × ${da[i]} = ${prod}.`);
    if (carry > 0) parts.push(`${prod} + ${carry} de retenue = ${tot}.`);
    if (ret > 0 && !expliquee) {
      parts.push(`${tot} ${nomRang(i)}, c'est ${rang(ret, i + 1)} et ${rang(pose, i)} : je pose ${pose} et je retiens ${ret}.`);
      expliquee = true;
    } else if (ret > 0) {
      parts.push(`Je pose ${pose} et je retiens ${rang(ret, i + 1)}.`);
    } else {
      parts.push(`Je pose ${pose}.`);
    }
    carry = ret;
  }
  if (carry > 0) parts.push(`Il reste ${rang(carry, da.length)} de retenue : je l'écris à gauche.`);
  parts.push(`Donc ${a} × ${b} = ${a * b}.`);
  return parts.join(" ");
}

// --------------------------------------------------------------------------
// Numeration
// --------------------------------------------------------------------------
/** Decomposition complete « 5 milliers, 0 centaine, 6 dizaines et 6 unités ». */
export function decompositionRangs(n: number, nbRangs = String(n).length): string {
  const morceaux: string[] = [];
  for (let r = nbRangs - 1; r >= 0; r--) morceaux.push(rang(Math.floor(n / Math.pow(10, r)) % 10, r));
  return morceaux.length === 1 ? morceaux[0] : `${morceaux.slice(0, -1).join(", ")} et ${morceaux[morceaux.length - 1]}`;
}

/** Lettres -> chiffres. */
export function correctionEcrire(n: number, lettres: string): string {
  return `« ${lettres} », c'est ${decompositionRangs(n)}. Donc ça s'écrit ${n}.`;
}

/** Decomposer par rang. */
export function correctionDecomposer(n: number, nbRangs: number): string {
  // L'ordre des rangs (le POURQUOI), puis la decomposition une seule fois
  // (06/12 : plus de « le 5 est aux milliers... Donc 5 milliers » redit).
  const noms: string[] = [];
  for (let r = nbRangs - 1; r >= 0; r--) noms.push(`les ${nomRang(r)}`);
  const ordre = `${noms.slice(0, -1).join(", ")} et ${noms[noms.length - 1]}`;
  return `Chaque chiffre a sa place : de gauche à droite, ${ordre}. Donc ${n}, c'est ${decompositionRangs(n, nbRangs)}.`;
}

/** Chiffre d'un rang (place = 1, 10, 100, 1000). 10/12 (Manu) : « quelle est
 *  la valeur du chiffre des dizaines ? » etait un piege (on repond 5 pour 50) :
 *  on demande le CHIFFRE, la correction le dit, rien d'autre. Se lit par
 *  morceaux existants (frag:dans, nombre, frag:le-chiffre-des-…-est, chiffre). */
export function correctionChiffreRang(n: number, place: number): string {
  const r = Math.round(Math.log10(place));
  return `Dans ${n}, le chiffre des ${nomRang(r)} est ${Math.floor(n / place) % 10}.`;
}

/** Termes de la decomposition additive d'un nombre de 4 chiffres, rang 0
 *  compris : 7405 -> [7000, 400, 0, 5]. */
export function termesDecomposition(n: number): number[] {
  return [1000, 100, 10, 1].map((p) => (Math.floor(n / p) % 10) * p);
}

/** Nombre a trous (« 7458 = 7000 + 400 + … + 8 ») : l'egalite complete, rien
 *  d'autre (10/12, pas de billets, pas de « valeur »). Nombres et signes
 *  seulement : se lit par morceaux pour n'importe quel nombre. */
export function correctionDecompositionTrou(n: number): string {
  return `${n} = ${termesDecomposition(n).join(" + ")}.`;
}

/** Nombre de dizaines / centaines dans n (textes v3, lot 1) : on change la
 *  somme en billets de 10 € ou de 100 €, rang par rang (milliers, centaines,
 *  dizaines). Plus de « entieres » ni de « 44, c'est le chiffre des centaines ». */
export function correctionCompterRangs(n: number, diviseur: number): string {
  const r = diviseur === 100 ? 2 : 1;
  const q = Math.floor(n / diviseur);
  const reste = n % diviseur;
  // rangs utiles, du plus grand au rang du billet : [rang, chiffre, billets]
  const rangs: [number, number, number][] = [];
  for (let k = String(n).length - 1; k >= r; k--) {
    const c = Math.floor(n / 10 ** k) % 10;
    rangs.push([k, c, c * 10 ** (k - r)]);
  }
  // Un rang a 0 ne donne aucun billet : on ne le dit pas (06/12, « 0 dizaine,
  // c'est 0 billet » etait une etape vide). Le premier rang n'est jamais 0.
  const utiles = rangs.filter(([, c], i) => i === 0 || c > 0);
  const parts = [`On change ${n} € en billets de ${diviseur} €.`];
  utiles.forEach(([k, c, b], i) =>
    parts.push(`${cap(rang(c, k))}, c'est ${i > 0 && r === 2 ? "encore " : ""}${qte(b, "billet")}.`),
  );
  if (utiles.length > 1) parts.push(`${utiles.map((x) => x[2]).join(" + ")} = ${q}.`);
  parts.push(reste > 0 ? `Il reste ${reste} € : pas assez pour un billet de plus.` : "Il ne reste rien.");
  parts.push(`Donc dans ${n}, il y a ${rang(q, r)}.`);
  return parts.join(" ");
}

/** Comparer deux nombres (avec unite eventuelle, ex. « € »). */
export function correctionComparer(a: number, b: number, unite = ""): string {
  const u = unite ? ` ${unite}` : "";
  const s = a < b ? "<" : a > b ? ">" : "=";
  const donc = `Donc ${a}${u} ${s} ${b}${u}.`;
  if (a === b) return `${a} et ${b}, c'est le même nombre. ${donc}`;
  const la = String(a).length;
  const lb = String(b).length;
  if (la !== lb)
    return `${a} a ${qte(la, "chiffre")}, ${b} en a ${lb}. Le nombre qui a le plus de chiffres est le plus grand. ${donc}`;
  if (la === 1)
    return `${a} et ${b} n'ont qu'un chiffre. Quand on compte, ${a} vient ${a < b ? "avant" : "après"} ${b}. ${donc}`;
  const ca = chiffres(a);
  const cb = chiffres(b);
  let i = 0;
  while (ca[i] === cb[i]) i++;
  const parts = [
    `${a} et ${b} ont tous les deux ${la} chiffres : on compare les chiffres en partant de la gauche.`,
  ];
  if (i > 0) parts.push(`Les deux commencent par ${String(a).slice(0, i)}.`);
  parts.push(`Au rang des ${nomRang(la - 1 - i)}, ${ca[i]} ${s} ${cb[i]}.`);
  parts.push(donc);
  return parts.join(" ");
}

/** Le plus grand d'une liste. */
export function correctionRanger(list: number[]): string {
  const M = Math.max(...list);
  const L = String(M).length;
  const memeLong = list.filter((x) => String(x).length === L);
  const parts = ["On compare d'abord le nombre de chiffres, puis les chiffres en partant de la gauche."];
  if (memeLong.length === 1) {
    parts.push(`${M} est le seul nombre à ${L} chiffres.`);
  } else {
    parts.push(memeLong.length === list.length ? `Ils ont tous ${L} chiffres.` : `Les nombres à ${L} chiffres sont ${memeLong.join(" et ")}.`);
    const cm = chiffres(M);
    let autres = memeLong.filter((x) => x !== M);
    let p = 0;
    while (autres.some((x) => chiffres(x)[p] === cm[p])) {
      autres = autres.filter((x) => chiffres(x)[p] === cm[p]);
      p++;
    }
    if (p > 0) parts.push(`${M} et ${autres[0]} commencent par ${String(M).slice(0, p)}.`);
    parts.push(`Au rang des ${nomRang(L - 1 - p)}, c'est ${M} qui a le plus grand chiffre, le ${cm[p]}.`);
  }
  parts.push(`Donc le plus grand est ${M}.`);
  return parts.join(" ");
}

/** Centaine (ou millier, dizaine) juste en dessous. */
export function correctionEncadrer(n: number, pas: number): string {
  const r = pas === 1000 ? 3 : pas === 100 ? 2 : 1;
  const q = Math.floor(n / pas);
  const reste = n % pas;
  const inf = q * pas;
  const art = r === 3 ? "le" : "la";
  return [
    `${n}, c'est ${rang(q, r)} et ${rang(reste, 0)}.`,
    `${rangRond(q, r)}, ça s'écrit ${inf}.`,
    `${n} est entre ${inf} et ${inf + pas}.`,
    `Donc ${art} ${nomRang(r, false)} juste en dessous de ${n}, c'est ${inf}.`,
  ].join(" ");
}

export function correctionVoisin(n: number, apres: boolean): string {
  return apres
    ? `Le nombre juste après, c'est 1 de plus. ${n} + 1 = ${n + 1}. Donc juste après ${n}, c'est ${n + 1}.`
    : `Le nombre juste avant, c'est 1 de moins. ${n} − 1 = ${n - 1}. Donc juste avant ${n}, c'est ${n - 1}.`;
}

/** + ou − 10 / 100 / 1000 : on ajoute ou enleve 1 dizaine / centaine / millier. */
export function correctionBond(n: number, pas: number, plus: boolean): string {
  const r = pas === 1000 ? 3 : pas === 100 ? 2 : 1;
  const q = Math.floor(n / pas);
  const reste = n % pas;
  const q2 = plus ? q + 1 : q - 1;
  const ans = plus ? n + pas : n - pas;
  const s = plus ? "+" : "−";
  const avecReste = (k: number) => (reste > 0 ? `${rang(k, r)} et ${rang(reste, 0)}` : rang(k, r));
  return [
    `${plus ? "Ajouter" : "Enlever"} ${pas}, c'est ${plus ? "ajouter" : "enlever"} 1 ${nomRang(r, false)}.`,
    `${n}, c'est ${avecReste(q)}.`,
    `${q} ${s} 1 = ${q2} : ça fait ${avecReste(q2)}.`,
    `Donc ${n} ${s} ${pas} = ${ans}.`,
  ].join(" ");
}

/** Droite graduee. */
export function correctionDroite(from: number, step: number, at: number): string {
  const k = Math.round((at - from) / step);
  const parts = [
    `D'une graduation à la suivante, on avance de ${step}.`,
    `La flèche est ${qte(k, "graduation")} après ${from}.`,
    `${k} × ${step} = ${k * step}.`,
  ];
  if (from > 0) parts.push(`${from} + ${k * step} = ${at}.`);
  parts.push(`Donc la flèche montre ${at}.`);
  return parts.join(" ");
}

// --------------------------------------------------------------------------
// Mesures : conversions, comparaisons, unites, heures et durees
// --------------------------------------------------------------------------
/** Unite : abreviation invariable (« cm ») ou nom accorde ({s:"semaine", p:"semaines"}). */
export type Unite = string | { s: string; p: string };
function u(n: number, unit: Unite): string {
  return typeof unit === "string" ? unit : n < 2 ? unit.s : unit.p;
}

/** Grande unite -> petite unite (x grand = ? petit). */
export function correctionConversion(x: number, from: Unite, to: Unite, f: number, nf: (n: number) => string = ID): string {
  const ans = x * f;
  if (x === 1) return `Il n'y a rien à calculer : c'est à connaître par cœur. Donc 1 ${u(1, from)} = ${nf(f)} ${u(f, to)}.`;
  return `1 ${u(1, from)} = ${nf(f)} ${u(f, to)}. ${x} ${u(x, from)}, c'est ${x} fois ${nf(f)} ${u(f, to)}. ${x} × ${nf(f)} = ${nf(ans)}. Donc ${x} ${u(x, from)} = ${nf(ans)} ${u(ans, to)}.`;
}

/** Petite unite -> grande unite (grand petit = ? grand). */
export function correctionConversionInverse(x: number, from: Unite, to: Unite, f: number, nf: (n: number) => string = ID): string {
  const grand = x * f;
  return `${nf(f)} ${u(f, to)} = 1 ${u(1, from)}. On cherche combien de fois ${nf(f)} ${u(f, to)} il y a dans ${nf(grand)} ${u(grand, to)}. ${x} × ${nf(f)} = ${nf(grand)}. Donc ${nf(grand)} ${u(grand, to)} = ${x} ${u(x, from)}.`;
}

/** Comparer a (grande unite) et b (petite unite). */
export function correctionComparerMesures(a: number, ua: string, b: number, ub: string, f: number): string {
  const normA = a * f;
  const s = normA < b ? "<" : normA > b ? ">" : "=";
  const conv = a === 1 ? `1 ${ua} = ${f} ${ub}.` : `1 ${ua} = ${f} ${ub}, donc ${a} ${ua} = ${normA} ${ub}.`;
  return `Pour comparer, on met les deux mesures dans la même unité, en ${ub}. ${conv} ${normA} ${ub} ${s} ${b} ${ub}. Donc ${a} ${ua} ${s} ${b} ${ub}.`;
}

const RAISON_UNITE: Record<string, string> = {
  mm: "c'est très petit. Il faut 10 mm pour faire 1 cm",
  cm: "c'est petit : ça tient sur une règle de 30 cm",
  m: "c'est grand. 1 m, c'est déjà 100 cm, plus long qu'une règle",
  km: "c'est très long. 1 km, c'est 1000 m : il faut marcher longtemps",
  g: "c'est léger. Il faut 1000 g pour faire 1 kg",
  kg: "c'est lourd. 1 kg, c'est déjà 1000 g",
  mL: "c'est très peu de liquide. Il faut 1000 mL pour faire 1 L",
  cL: "c'est une petite quantité de liquide. Il faut 100 cL pour faire 1 L",
  dL: "c'est un peu de liquide. Il faut 10 dL pour faire 1 L",
  L: "c'est beaucoup de liquide. 1 L, c'est une grande bouteille",
};
/** Choisir l'unite adaptee. */
export function correctionUnite(obj: string, unite: string): string {
  const raison = RAISON_UNITE[unite];
  return raison ? `${cap(obj)}, ${raison}. Donc on mesure en ${unite}.` : `On mesure ${obj} en ${unite}.`;
}

/** « 3 h » / « 3 h 45 » (minutes sur deux chiffres). */
export function fmtHeure(h: number, m: number): string {
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, "0")}`;
}
/** Duree lisible : « 45 min », « 1 h », « 1 h 30 min ». */
export function fmtDuree(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}
const horloge12 = (h: number) => ((((h - 1) % 12) + 12) % 12) + 1;

/** Lire l'heure (h de 1 a 12, m minutes). */
export function correctionLireHeure(h: number, m: number): string {
  if (m === 0)
    return `La petite aiguille montre les heures : elle est sur le ${h}. La grande aiguille est sur le 12 : c'est l'heure pile. Donc il est ${h} h.`;
  return `La petite aiguille montre les heures : elle a passé le ${h}, mais pas encore le ${horloge12(h + 1)}. La grande aiguille montre les minutes : elle indique ${qte(m, "minute")}. Donc il est ${fmtHeure(h, m)}.`;
}

/** 24 h <-> 12 h (apres-midi). */
export function correctionApresMidi(h24: number, vers12: boolean): string {
  const h12 = h24 - 12;
  if (vers12)
    return `Le cadran ne va que jusqu'à 12. L'après-midi, l'aiguille fait un deuxième tour : on enlève 12. ${h24} − 12 = ${h12}. Donc ${h24} h, c'est ${h12} h de l'après-midi.`;
  return `Une journée a 24 heures, mais le cadran n'en montre que 12. L'après-midi, on ajoute les 12 heures du matin. ${h12} + 12 = ${h24}. Donc ${h12} h de l'après-midi, c'est ${h24} h.`;
}

/** « h h 30 = ? min ». */
export function correctionHeuresEtDemie(h: number): string {
  const total = h * 60 + 30;
  const conv = h === 1 ? "1 h = 60 min." : `1 h = 60 min, donc ${h} h = ${h * 60} min.`;
  return `${h} h 30, c'est ${h} h et encore 30 min. ${conv} ${h * 60} + 30 = ${total}. Donc ${h} h 30 = ${total} min.`;
}

/** Duree entre deux heures (reponse en minutes). */
export function correctionDuree(sH: number, sM: number, eH: number, eM: number): string {
  const dur = eH * 60 + eM - (sH * 60 + sM);
  const S = fmtHeure(sH, sM);
  const E = fmtHeure(eH, eM);
  // Un seul morceau (06/12, sans redondance) : on ne dit plus « On compte le
  // temps de S a E. De S a E, il y a ... » ; on dit d'ou vient le nombre.
  if (eH === sH)
    return sM === 0
      ? `De ${S} à ${E}, on part de l'heure pile, 0 min, et on arrive à ${eM} min. Donc il s'écoule ${dur} min.`
      : `De ${S} à ${E}, on compte les minutes : ${eM} − ${sM} = ${dur}. Donc il s'écoule ${dur} min.`;
  if (eM === 0 && (sM === 0 || eH === sH + 1)) {
    if (sM > 0)
      return `De ${S} à ${E}, il faut ${dur} min pour finir l'heure, car ${sM} + ${dur} = 60. Donc il s'écoule ${dur} min.`;
    const H = eH - sH;
    return H === 1
      ? `De ${S} à ${E}, il y a 1 h, et 1 h = 60 min. Donc il s'écoule 60 min.`
      : `De ${S} à ${E}, il y a ${H} h, et 1 h = 60 min. ${H} × 60 = ${dur}. Donc il s'écoule ${dur} min.`;
  }
  // Plusieurs morceaux : on passe par les heures pile.
  const segs: { txt: string; min: number }[] = [];
  let h0 = sH;
  if (sM > 0) {
    h0 = sH + 1;
    segs.push({ txt: `De ${S} à ${h0} h, il y a ${60 - sM} min.`, min: 60 - sM });
  }
  const H = eH - h0;
  if (H > 0) segs.push({ txt: `De ${h0} h à ${eH} h, il y a ${H} h, c'est ${H * 60} min.`, min: H * 60 });
  if (eM > 0) segs.push({ txt: `De ${eH} h à ${E}, il y a ${eM} min.`, min: eM });
  const parts = [
    `On avance de ${S} à ${E}, en passant par les heures pile.`,
    ...segs.map((s) => s.txt),
    `${segs.map((s) => s.min).join(" + ")} = ${dur}.`,
  ];
  parts.push(dur >= 60 ? `Donc il s'écoule ${dur} min, c'est-à-dire ${fmtDuree(dur)}.` : `Donc il s'écoule ${dur} min.`);
  return parts.join(" ");
}

/** Heure d'arrivee lue sur l'horloge (12 h) : depart sH (1..12) h sM + dur. */
export function correctionArrivee(sH: number, sM: number, dur: number): string {
  const H = Math.floor(dur / 60);
  const M = dur % 60;
  const total = sH * 60 + sM + dur;
  const arrH = horloge12(Math.floor(total / 60));
  const arrM = total % 60;
  const parts: string[] = [];
  parts.push(
    H > 0 && M > 0
      ? `On avance l'horloge de ${fmtDuree(dur)} : d'abord les heures, puis les minutes.`
      : `On avance l'horloge de ${fmtDuree(dur)}.`,
  );
  if (total >= 13 * 60) parts.push("Après 12, l'horloge repart à 1.");
  let h1 = sH;
  if (H > 0) {
    h1 = horloge12(sH + H);
    parts.push(`${fmtHeure(sH, sM)}, et ${H} h de plus : il est ${fmtHeure(h1, sM)}.`);
  }
  if (M > 0) {
    if (sM + M < 60) {
      parts.push(`Puis ${M} min de plus : il est ${fmtHeure(h1, sM + M)}.`);
    } else {
      const besoin = 60 - sM;
      const rest = M - besoin;
      const h2 = horloge12(h1 + 1);
      parts.push(
        rest === 0
          ? `Puis ${M} min de plus : il est ${h2} h.`
          : `Puis ${M} min de plus : ${besoin} min pour arriver à ${h2} h, et encore ${rest} min.`,
      );
    }
  }
  parts.push(`Donc l'horloge indique ${fmtHeure(arrH, arrM)}.`);
  return parts.join(" ");
}

/** Lecture d'instruments (regle, balance, verre gradue). */
export function correctionRegle(L: number): string {
  return `On place le 0 de la règle au début du trait. La fin du trait arrive sur ${L}. Donc il mesure ${L} cm.`;
}
export function correctionBalance(v: number): string {
  return `L'aiguille montre la masse en grammes : elle pointe sur ${v}. Donc l'objet pèse ${v} g.`;
}
export function correctionVerre(v: number): string {
  return `On lit le trait où arrive le liquide : ${v}. Donc il y a ${v} cL.`;
}

// --------------------------------------------------------------------------
// Fractions
// --------------------------------------------------------------------------
export function correctionFractionNommer(num: number, den: number): string {
  return `La figure est partagée en ${den} parts égales. ${num} ${num > 1 ? "sont coloriées" : "est coloriée"}. Donc c'est ${num}/${den}.`;
}
export function correctionFractionColorier(num: number, den: number): string {
  return `Pour ${num}/${den}, on partage la figure en ${den} parts égales et on en prend ${num}. Donc on colorie ${qte(num, "part")} sur ${den}.`;
}
export function correctionFractionComparer1(num: number, den: number): string {
  const tout = `${den}/${den}, c'est toutes les parts : ça fait 1.`;
  if (num === den) return `${den}/${den}, c'est toutes les parts : on a toute la figure. Donc ${num}/${den} = 1.`;
  if (num < den) return `${tout} ${num}/${den}, c'est seulement ${qte(num, "part")} sur ${den}. Donc ${num}/${den} < 1.`;
  return `${tout} ${num}/${den}, c'est ${num} parts : plus que les ${den} parts du tout. Donc ${num}/${den} > 1.`;
}
/** « le quart de 16 » : articleDe = « le quart de » (ou « 1/7 de »). */
export function correctionFractionQuantite(articleDe: string, den: number, quantite: number): string {
  const k = quantite / den;
  return `${cap(articleDe)} ${quantite}, c'est une part quand on partage ${quantite} en ${den} parts égales. ${den} × ${k} = ${quantite}. Donc ${quantite} ÷ ${den} = ${k} : ${articleDe} ${quantite}, c'est ${k}.`;
}

// --------------------------------------------------------------------------
// Problemes
// --------------------------------------------------------------------------
type NF = (n: number) => string;

export function correctionProblemeAddSub(type: string, a: number, b: number, nf: NF = ID): string {
  switch (type) {
    case "ajout":
      return `On en ajoute, donc il y en a plus : on fait une addition. ${nf(a)} + ${nf(b)} = ${nf(a + b)}. Donc il y en a ${nf(a + b)} maintenant.`;
    case "reunion":
      return `On réunit les deux quantités : on fait une addition. ${nf(a)} + ${nf(b)} = ${nf(a + b)}. Donc il y en a ${nf(a + b)} en tout.`;
    case "retrait":
      return `On en enlève, donc il en reste moins : on fait une soustraction. ${nf(a)} − ${nf(b)} = ${nf(a - b)}. Donc il en reste ${nf(a - b)}.`;
    case "de_plus":
      return `C'est autant que ${nf(a)}, et encore ${nf(b)} de plus : on fait une addition. ${nf(a)} + ${nf(b)} = ${nf(a + b)}. Donc il y en a ${nf(a + b)}.`;
    case "de_moins":
      return `C'est ${nf(b)} de moins que ${nf(a)} : on fait une soustraction. ${nf(a)} − ${nf(b)} = ${nf(a - b)}. Donc il y en a ${nf(a - b)}.`;
    case "etat_recu": // a = total final, b = recu
      return `Au début, il y en avait ${nf(b)} de moins qu'à la fin. Pour retrouver le début, on enlève ${nf(b)} : ${nf(a)} − ${nf(b)} = ${nf(a - b)}. Donc au début, il y en avait ${nf(a - b)}.`;
    default: // etat_don : a = reste, b = donne
      return `Au début, il y en avait plus : ce qui reste, et ce qui est parti. On les ajoute : ${nf(a)} + ${nf(b)} = ${nf(a + b)}. Donc au début, il y en avait ${nf(a + b)}.`;
  }
}

export function correctionProblemeMultDiv(type: string, x: number, y: number, nf: NF = ID): string {
  switch (type) {
    case "groupement": // x groupes de y
      return `${nf(x)} groupes de ${nf(y)}, c'est ${nf(y)} répété ${nf(x)} fois : on fait une multiplication. ${nf(x)} × ${nf(y)} = ${nf(x * y)}. Donc il y en a ${nf(x * y)} en tout.`;
    case "partage": // total x en y parts
      return `On partage ${nf(x)} en ${nf(y)} parts égales : on fait une division. ${nf(y)} × ${nf(x / y)} = ${nf(x)}. Donc ${nf(x)} ÷ ${nf(y)} = ${nf(x / y)} : chaque part a ${nf(x / y)}.`;
    case "quotition": // total x, paquets de y
      return `On fait des paquets de ${nf(y)} : on cherche combien de fois ${nf(y)} il y a dans ${nf(x)}. ${nf(x / y)} × ${nf(y)} = ${nf(x)}. Donc il y a ${qte(x / y, "paquet", "paquets", nf)}.`;
    default: // fois_plus : y fois plus que x
      return `${nf(y)} fois plus que ${nf(x)}, c'est ${nf(x)} répété ${nf(y)} fois : on fait une multiplication. ${nf(x)} × ${nf(y)} = ${nf(x * y)}. Donc il y en a ${nf(x * y)}.`;
  }
}

/** Composer une somme (centimes) avec les plus grands billets d'abord. */
export function correctionComposer(target: number, euro: (c: number) => string): string {
  const units = [5000, 2000, 1000, 500, 200, 100, 50, 20, 10];
  const parts: string[] = [];
  let rest = target;
  for (const v of units) {
    while (rest >= v) {
      parts.push(v >= 100 ? `${v / 100} €` : `${v} c`);
      rest -= v;
    }
  }
  const idee = `Il faut faire exactement ${euro(target)}.`;
  if (parts.length === 1) return `${idee} Il existe un billet ou une pièce de cette valeur. Donc on peut donner ${parts[0]}, tout simplement.`;
  return `${idee} On prend à chaque fois le plus grand billet ou la plus grande pièce qui ne dépasse pas ce qui manque. Par exemple : ${parts.join(" + ")} = ${euro(target)}.`;
}

export function correctionRendre(paid: number, price: number, nf: NF = ID): string {
  const r = paid - price;
  return `On donne ${nf(paid)} € pour payer ${nf(price)} €. On rend ce qui a été donné en trop : ${nf(paid)} − ${nf(price)} = ${nf(r)}. Donc on rend ${nf(r)} €.`;
}

/** Problemes en deux etapes. */
export function correctionDeuxEtapes(type: string, x: number, y: number, c: number, nf: NF = ID): string {
  switch (type) {
    case "mul_add":
    case "mul_sub": {
      const r1 = x * y;
      const add = type === "mul_add";
      const ans = add ? r1 + c : r1 - c;
      return `D'abord, ${nf(x)} groupes de ${nf(y)} : ${nf(x)} × ${nf(y)} = ${nf(r1)}. Ensuite, on en ${add ? "ajoute" : "enlève"} ${nf(c)} : ${nf(r1)} ${add ? "+" : "−"} ${nf(c)} = ${nf(ans)}. Donc ${add ? "il y en a" : "il en reste"} ${nf(ans)}.`;
    }
    case "mul_rsub": {
      const r1 = x * y;
      return `D'abord, le prix total : ${nf(x)} × ${nf(y)} = ${nf(r1)} €. Ensuite, ce qui n'est pas dépensé : ${nf(c)} − ${nf(r1)} = ${nf(c - r1)} €. Donc la réponse est ${nf(c - r1)} €.`;
    }
    case "add_rsub": {
      const r1 = x + y;
      return `D'abord, tout ce qui est dépensé : ${nf(x)} + ${nf(y)} = ${nf(r1)} €. Ensuite, ce qui n'est pas dépensé : ${nf(c)} − ${nf(r1)} = ${nf(c - r1)} €. Donc il reste ${nf(c - r1)} €.`;
    }
    case "add_div": {
      const r1 = x + y;
      const q = r1 / c;
      return `D'abord, on réunit tout : ${nf(x)} + ${nf(y)} = ${nf(r1)}. Ensuite, on partage en ${nf(c)} parts égales : ${nf(c)} × ${nf(q)} = ${nf(r1)}. Donc ${nf(r1)} ÷ ${nf(c)} = ${nf(q)} : chaque part a ${nf(q)}.`;
    }
    default: {
      // add_sub : (x + y) - c
      const r1 = x + y;
      return `D'abord, on réunit : ${nf(x)} + ${nf(y)} = ${nf(r1)}. Ensuite, on enlève ce qui part : ${nf(r1)} − ${nf(c)} = ${nf(r1 - c)}. Donc il en reste ${nf(r1 - c)}.`;
    }
  }
}

/** Probleme de mesures : produit (n objets de per unites). */
export function correctionMesureProduit(n: number, per: number, unite: string, nf: NF = ID): string {
  return `Il y a ${nf(n)} fois ${nf(per)} ${unite} : on fait une multiplication. ${nf(n)} × ${nf(per)} = ${nf(n * per)}. Donc ça fait ${nf(n * per)} ${unite}.`;
}

/** Probleme de mesures : convertir g grand en petit, puis ajouter / enlever b. */
export function correctionMesureAjoutRetrait(
  g: number, grand: string, petit: string, f: number, b: number, ajout: boolean, nf: NF = ID,
): string {
  const a = g * f;
  const ans = ajout ? a + b : a - b;
  const conv = g === 1 ? `1 ${grand} = ${nf(f)} ${petit}.` : `1 ${grand} = ${nf(f)} ${petit}, donc ${g} ${grand} = ${nf(a)} ${petit}.`;
  return `On met tout dans la même unité, en ${petit}. ${conv} Ensuite, ${nf(a)} ${ajout ? "+" : "−"} ${nf(b)} = ${nf(ans)}. Donc ça fait ${nf(ans)} ${petit}.`;
}
