// Petit haut-parleur a cote d'un mot / d'une phrase / d'un choix : le toucher
// fait entendre CE morceau. Affiche seulement si un son existe deja pour ce
// texte exact (aucun bouton mort, aucun faux son).

import { Volume2 } from "lucide-react";
import { useLecteurEcran } from "@/lib/voix/LecteurEcran";

export function HautParleurItem({ texte }: { texte: string }) {
  const lecteur = useLecteurEcran();
  if (!lecteur || !lecteur.disponible || !lecteur.proseJouable(texte)) return null;
  return (
    <button
      type="button"
      className="kk-hp-item"
      aria-label={`Écouter : ${texte}`}
      onClick={(e) => {
        e.stopPropagation();
        lecteur.lire(texte);
      }}
    >
      <Volume2 size={20} aria-hidden="true" />
    </button>
  );
}
