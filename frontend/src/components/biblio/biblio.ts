// Bibliotheque (refonte phase 3) : aides de PRESENTATION uniquement.
//   - textes deja lus : memorises sur l'appareil (localStorage, cle kerskol_*
//     donc purgee a la deconnexion), jamais envoyes au serveur ;
//   - couverture : illustration si presente (manifeste), sinon aplat de la
//     couleur du theme + initiale du titre ;
//   - filtres : familles de themes lisibles par une enfant.
import type { BiblioTexte } from "../../domain/francais/bibliotheque";
import manifeste from "./couvertures.json";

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

// ----------------------------------------------------------------------------
// Couvertures (audit final B2). Une illustration par histoire est dessinee a
// part (public/biblio/couvertures/<id>.webp, carre 512 px, WebP < 40 Ko). La
// liste des fichiers PRESENTS est generee par tools/biblio/couvertures-manifest.mjs
// dans couvertures.json : on ne demande jamais une image absente (pas de 404).
// Sans image : repli HONNETE, aplat de la couleur du theme + initiale du titre.
// Plus aucun pictogramme devine (le papillon pour « Le Corbeau et le Renard »
// induisait l'enfant en erreur).
const COUVERTURES_PRESENTES: ReadonlySet<string> = new Set((manifeste as { ids: string[] }).ids);

export type CategorieCouverture = Exclude<FiltreBiblio, "tous" | "a-lire"> | "autre";

// Aplat (fond) et encre (initiale) par categorie : couples verifies >= 4.5:1.
export const TEINTES_COUVERTURE: Record<CategorieCouverture, { fond: string; encre: string }> = {
  animaux: { fond: "#DCF0E3", encre: "#1E6B45" },
  nature: { fond: "#FFF3BF", encre: "#6B4E00" },
  merveilleux: { fond: "#EDE4F7", encre: "#5B3F86" },
  rire: { fond: "#FDE7C8", encre: "#8F3F00" },
  autre: { fond: "#E3E8FB", encre: "#33478F" },
};

const ORDRE_CATEGORIES: Exclude<CategorieCouverture, "autre">[] = ["merveilleux", "rire", "animaux", "nature"];

export function categorieTexte(t: Pick<BiblioTexte, "theme">): CategorieCouverture {
  return ORDRE_CATEGORIES.find((c) => MOTS[c].test(t.theme)) ?? "autre";
}

// Articles retires pour l'initiale (« Le Corbeau… » -> C, « L'Écureuil » -> É).
const ARTICLE = /^(?:(?:le|la|les|un|une|des|du|de)\s+|l['’]\s*)/i;

export function initialeTitre(titre: string): string {
  const sans = titre.trim().replace(ARTICLE, "");
  const lettre = [...sans].find((ch) => /\p{L}/u.test(ch)) ?? titre.trim()[0] ?? "?";
  return lettre.toLocaleUpperCase("fr-FR");
}

export interface CouvertureInfo {
  /** Chemin de l'illustration si elle existe, sinon null (repli). */
  image: string | null;
  categorie: CategorieCouverture;
  fond: string;
  encre: string;
  initiale: string;
}

export function couvertureTexte(t: BiblioTexte, presentes: ReadonlySet<string> = COUVERTURES_PRESENTES): CouvertureInfo {
  const categorie = categorieTexte(t);
  const { fond, encre } = TEINTES_COUVERTURE[categorie];
  return {
    image: presentes.has(t.id) ? `/biblio/couvertures/${t.id}.webp` : null,
    categorie,
    fond,
    encre,
    initiale: initialeTitre(t.titre),
  };
}
