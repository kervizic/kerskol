// Bascule enfant « lecture automatique » depuis l'ecran d'exercice, a cote du
// bouton haut-parleur. Refonte phase 3 : icone DIFFERENTE du haut-parleur
// « Relire » (ondes sonores quand la lecture auto est active, haut-parleur
// barre quand elle est coupee), etat enfonce visible (aria-pressed) et libelle
// « Lecture auto » visible sur tablette.

import { AudioLines, AudioLinesOff } from "lucide-react";
import { IconButton } from "./kit/IconButton";

interface AutoReadToggleProps {
  active: boolean;
  disponible: boolean;
  onToggle: () => void;
}

export function AutoReadToggle({ active, disponible, onToggle }: AutoReadToggleProps) {
  if (!disponible) return null;
  const label = active ? "Couper la lecture automatique" : "Activer la lecture automatique";
  return (
    <IconButton
      icon={active ? AudioLines : AudioLinesOff}
      label={label}
      text="Lecture auto"
      pressed={active}
      onClick={onToggle}
    />
  );
}
