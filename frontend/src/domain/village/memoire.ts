// Memoire du village : l'etape d'un batiment NE REDESCEND JAMAIS.
//
// Choix (documente) : stockage LOCAL de l'appareil (localStorage, une cle par
// profil), sans aucune migration ni ecriture en base. On garde, par batiment,
// la plus haute etape deja affichee.
// Limite : la memoire est propre a l'appareil. Sur un nouvel appareil (ou si
// le stockage est vide), le village repart de l'etape calculee, qui peut etre
// plus basse si l'enfant a regresse depuis ; et la fete de passage n'est
// jouee qu'une fois PAR APPAREIL.

import { BATIMENTS, NB_ETAPES, type BatimentId } from "./batiments";

const PREFIX = "kerskol_village_";

export type EtapesMemorisees = Partial<Record<BatimentId, number>>;

export function cleMemoire(profilId: string): string {
  return PREFIX + profilId;
}

export function lireMemoire(profilId: string, store: Pick<Storage, "getItem"> | null = stockage()): EtapesMemorisees | null {
  if (!store) return null;
  try {
    const raw = store.getItem(cleMemoire(profilId));
    if (!raw) return null;
    const v = JSON.parse(raw) as { etapes?: Record<string, unknown> };
    const out: EtapesMemorisees = {};
    for (const b of BATIMENTS) {
      const e = Number(v?.etapes?.[b.id]);
      if (Number.isFinite(e) && e >= 1) out[b.id] = Math.min(NB_ETAPES, Math.round(e));
    }
    return out;
  } catch {
    return null;
  }
}

export function ecrireMemoire(profilId: string, etapes: EtapesMemorisees, store: Pick<Storage, "setItem"> | null = stockage()): void {
  if (!store) return;
  try {
    store.setItem(cleMemoire(profilId), JSON.stringify({ v: 1, etapes }));
  } catch {
    /* quota / mode prive : le village reste affiche, sans memoire */
  }
}

export interface Fusion {
  etapes: Record<BatimentId, number>; // etape a afficher (jamais en dessous de la memoire)
  memoire: EtapesMemorisees; // a ecrire
  passages: { id: BatimentId; de: number; vers: number }[]; // fetes a jouer
}

// Fusionne la memoire et les etapes calculees (null = inconnue).
//  - etape affichee = max(memoire, calculee) ;
//  - un passage (fete) seulement si une memoire existait pour ce batiment et
//    que la calculee la depasse : la toute premiere visite sur un appareil
//    enregistre l'etat sans fete (sinon un enfant deja avance aurait 11 fetes).
export function fusionnerEtapes(
  memoire: EtapesMemorisees | null,
  calculees: Partial<Record<BatimentId, number | null>>,
): Fusion {
  const etapes = {} as Record<BatimentId, number>;
  const nouvelle: EtapesMemorisees = {};
  const passages: Fusion["passages"] = [];
  for (const b of BATIMENTS) {
    const avant = memoire?.[b.id];
    const calc = calculees[b.id];
    const e = Math.max(avant ?? 1, calc ?? 1);
    etapes[b.id] = e;
    if (avant != null || calc != null) nouvelle[b.id] = e;
    if (avant != null && calc != null && calc > avant) passages.push({ id: b.id, de: avant, vers: calc });
  }
  return { etapes, memoire: nouvelle, passages };
}

function stockage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}
