// Ecran de CORRECTION partage (QCM, classement, clic, remise en ordre) :
// apres « Valider », on garde CE QUE L'ENFANT A CHOISI, on marque chaque item
// juste (✓) ou faux (✗) - pictogramme + texte + couleur, jamais la couleur
// seule - et, pour chaque item faux, on montre la bonne reponse.
//
// Avant : apres validation, seul le bon bouton restait mis en avant ; le choix
// de l'enfant disparaissait (tout le reste passait en gris), si bien que
// « Regarde la réponse » ne montrait ni l'erreur ni ce qui avait ete choisi.
//
// Le SERVEUR reste seul juge du verdict global ; le marquage par item utilise
// `attendu` (deja envoye au client pour le feedback), comme avant.

import { Check, X } from "lucide-react";

export type EtatChoix = "neutre" | "choisi" | "juste" | "faux" | "attendu";

// Etat d'un bouton de choix. `corrige` : la reponse est tombee.
export function etatChoix(choisi: boolean, bon: boolean, corrige: boolean): EtatChoix {
  if (!corrige) return choisi ? "choisi" : "neutre";
  if (choisi) return bon ? "juste" : "faux";
  return bon ? "attendu" : "neutre";
}

// Classe CSS a ajouter au bouton (prefixee d'un espace, ou vide).
export function classeChoix(e: EtatChoix): string {
  switch (e) {
    case "choisi":
      return " kk-qcm__opt--active";
    case "juste":
      return " kk-choix--juste";
    case "faux":
      return " kk-choix--faux";
    case "attendu":
      return " kk-choix--attendu";
    default:
      return "";
  }
}

// Pictogramme + petite mention dans le bouton corrige.
// `compact` : pictogramme seul (mention lue par les lecteurs d'ecran), pour les
// petites etiquettes de classement ; la ligne « c'était : … » porte le texte.
export function MarqueChoix({ etat, compact = false }: { etat: EtatChoix; compact?: boolean }) {
  const txt = (t: string) => <span className={compact ? "sr-only" : "kk-marque__txt"}>{t}</span>;
  if (etat === "juste")
    return (
      <span className="kk-marque kk-marque--juste">
        <Check size={20} strokeWidth={3} aria-hidden="true" />
        <span className="sr-only">ta réponse, c'est juste</span>
      </span>
    );
  if (etat === "faux")
    return (
      <span className="kk-marque kk-marque--faux">
        <X size={20} strokeWidth={3} aria-hidden="true" />
        {txt("ta réponse")}
      </span>
    );
  if (etat === "attendu")
    return (
      <span className="kk-marque kk-marque--attendu">
        <Check size={20} strokeWidth={3} aria-hidden="true" />
        {txt("bonne réponse")}
      </span>
    );
  return null;
}

// Petite pastille ✓ / ✗ devant un item (ligne de classement, case d'ordre).
export function PastilleItem({ juste }: { juste: boolean }) {
  return (
    <span className={`kk-pastille ${juste ? "kk-pastille--juste" : "kk-pastille--faux"}`}>
      {juste ? <Check size={18} strokeWidth={3} aria-hidden="true" /> : <X size={18} strokeWidth={3} aria-hidden="true" />}
      <span className="sr-only">{juste ? "juste" : "faux"}</span>
    </span>
  );
}

// « c'était : … » sous un item faux.
export function CetaitLigne({ attendu }: { attendu: string }) {
  return (
    <span className="kk-cetait">
      <Check size={16} strokeWidth={3} aria-hidden="true" /> c'était : <strong>{attendu}</strong>
    </span>
  );
}

// Rappel pour un choix fait HORS boutons (zone d'un schema, case d'un tableau,
// mot d'un texte) : « Ta réponse : X ✗ » et « C'était : Y ✓ ».
export function RappelChoix({ choisi, attendu, juste }: { choisi: string | null; attendu: string; juste: boolean }) {
  return (
    <div className="kk-rappel" role="group" aria-label="ta réponse">
      {choisi != null && choisi !== "" && (
        <span className={`kk-rappel__ligne ${juste ? "kk-rappel__ligne--juste" : "kk-rappel__ligne--faux"}`}>
          {juste ? <Check size={18} strokeWidth={3} aria-hidden="true" /> : <X size={18} strokeWidth={3} aria-hidden="true" />}
          Ta réponse : <strong>{choisi}</strong>
        </span>
      )}
      {!juste && (
        <span className="kk-rappel__ligne kk-rappel__ligne--juste">
          <Check size={18} strokeWidth={3} aria-hidden="true" /> C'était : <strong>{attendu}</strong>
        </span>
      )}
    </div>
  );
}

// Titre du bandeau de correction, accorde a ce qui est affiche.
//  - tout juste : « Bravo ! Tout est juste. » (ou le titre « une reponse ») ;
//  - plusieurs items : « Tu as 3 bonnes réponses sur 4. » + ou regarder ;
//  - une reponse : la bonne reponse est marquee ✓.
export function titreCorrection(o: { correct: boolean; justes?: number; total?: number }): string {
  const { correct, justes, total } = o;
  const multi = total != null && total > 1 && justes != null;
  if (correct) return multi ? "Bravo ! Tout est juste." : "Bravo ! C'est la bonne réponse.";
  if (multi && justes < total) {
    const bonnes = justes <= 1 ? `${justes} bonne réponse` : `${justes} bonnes réponses`;
    return `Tu as ${bonnes} sur ${total}. Regarde les ✗ : la bonne réponse est marquée ✓.`;
  }
  // Verdict serveur « faux » sans item marque faux ici (cas rare) : on renvoie
  // a l'explication plutot qu'a une marque absente.
  if (multi) return "Ce n'est pas tout à fait ça. Lis l'explication.";
  return "Ce n'est pas tout à fait ça. Regarde la bonne réponse, marquée ✓.";
}
