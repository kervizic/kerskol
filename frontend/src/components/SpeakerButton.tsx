// Bouton haut-parleur pour (re)lire une consigne/dictee a voix haute.
// - `disponible` : la voix est chargee (manifest + clips). Faux => rien (bouton mort inutile).
// - `jouable`    : CET enonce peut etre lu EN ENTIER (toutes ses briques existent).
//   Faux => bouton GRISE non cliquable : on prefere ne rien lire plutot qu'une
//   phrase incomplete (bug du 10/10 : clip d'un nombre non encore genere).
// Refonte phase 3 : bouton-icone du kit (infobulle, 48 px) avec le libelle
// visible « Relire » sur tablette, pour ne plus le confondre avec la bascule
// « Lecture auto » placee juste a cote.

import { Volume2 } from "lucide-react";
import { IconButton } from "./kit/IconButton";

interface SpeakerButtonProps {
  onClick: () => void;
  disponible: boolean;
  jouable?: boolean;
  label?: string;
  /** Libelle court visible sur tablette (par defaut « Relire »). */
  text?: string;
}

export function SpeakerButton({ onClick, disponible, jouable = true, label = "Lire à voix haute", text = "Relire" }: SpeakerButtonProps) {
  if (!disponible) return null;
  const titre = jouable ? label : "Audio bientôt disponible";
  return (
    <IconButton
      icon={Volume2}
      label={titre}
      text={text}
      onClick={jouable ? onClick : undefined}
      disabled={!jouable}
    />
  );
}
