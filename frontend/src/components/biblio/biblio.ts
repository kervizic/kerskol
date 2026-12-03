// Bibliotheque (refonte phase 3) : aides de PRESENTATION uniquement.
//   - textes deja lus : memorises sur l'appareil (localStorage, cle kerskol_*
//     donc purgee a la deconnexion), jamais envoyes au serveur ;
//   - couverture : emoji Fluent + teinte, deduits du theme du texte ;
//   - filtres : familles de themes lisibles par une enfant.
import type { BiblioTexte } from "../../domain/francais/bibliotheque";

const PREFIX = "kerskol_biblio_lus_";

export function lireTextesLus(profilId: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(PREFIX + profilId);
    const arr: unknown = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr.filter((x): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

export function marquerTexteLu(profilId: string, texteId: string): Set<string> {
  const lus = lireTextesLus(profilId);
  lus.add(texteId);
  try {
    window.localStorage.setItem(PREFIX + profilId, JSON.stringify([...lus]));
  } catch {
    /* stockage indisponible (mode prive) : le repere ne sera pas memorise */
  }
  return lus;
}

export type FiltreBiblio = "tous" | "animaux" | "nature" | "merveilleux" | "rire" | "a-lire";

export const FILTRES_BIBLIO: { id: FiltreBiblio; label: string }[] = [
  { id: "tous", label: "Tous" },
  { id: "animaux", label: "Animaux" },
  { id: "nature", label: "Nature" },
  { id: "merveilleux", label: "Contes et merveilleux" },
  { id: "rire", label: "Pour rire" },
  { id: "a-lire", label: "Pas encore lus" },
];

const MOTS: Record<Exclude<FiltreBiblio, "tous" | "a-lire">, RegExp> = {
  animaux: /animaux|oiseau|abeille/i,
  nature: /nature|jardin|fleur|printemps|promenade|lune|ferme/i,
  merveilleux: /merveilleux|conte|princesse|royaut|r[eê]ve/i,
  rire: /humour|b[eê]tise|joie/i,
};

export function filtrerTextes(textes: BiblioTexte[], filtre: FiltreBiblio, lus: Set<string>): BiblioTexte[] {
  if (filtre === "tous") return textes;
  if (filtre === "a-lire") return textes.filter((t) => !lus.has(t.id));
  const re = MOTS[filtre];
  return textes.filter((t) => re.test(t.theme));
}

// Couverture : premiere correspondance dans l'ordre (theme le plus parlant).
const COUVERTURES: [RegExp, string][] = [
  [/abeille|papillon/i, "papillon"],
  [/oiseau|voyage/i, "soleil"],
  [/princesse|royaut|conte/i, "etoile"],
  [/lune|nuit|sommeil|s[eé]r[eé]nit/i, "etoile"],
  [/humour|b[eê]tise|rire/i, "joie"],
  [/jouet|enfance/i, "jouet"],
  [/[eé]cole|curiosit/i, "crayon"],
  [/fleur|printemps|jardin/i, "fleur"],
  [/ferme|vacances/i, "poule"],
  [/amiti|famille|tendresse/i, "cadeau"],
  [/merveilleux|r[eê]ve|images|imagination/i, "etoile"],
  [/animaux/i, "@animal"],
  [/nature|promenade/i, "plante"],
];

// Teintes douces (fond de couverture), lisibles en clair ; en sombre elles
// sont melangees au fond par color-mix dans le CSS.
const TEINTES = ["#FDE7C8", "#DCF0E3", "#E3E8FB", "#F9E0E6", "#EDE4F7", "#FFF3BF", "#DDF1F4"];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

// Textes d'animaux (les plus nombreux : fables, Histoires naturelles) : un
// animal different selon le titre, pour que la grille ne soit pas monotone.
const ANIMAUX = ["lapin", "chat", "lion", "grenouille", "papillon", "poule", "tetard"];

export function couvertureTexte(t: BiblioTexte): { emoji: string; teinte: string } {
  let emoji = COUVERTURES.find(([re]) => re.test(t.theme))?.[1] ?? "livre";
  if (emoji === "@animal") emoji = ANIMAUX[hash(t.titre) % ANIMAUX.length];
  return { emoji, teinte: TEINTES[hash(t.auteur) % TEINTES.length] };
}
