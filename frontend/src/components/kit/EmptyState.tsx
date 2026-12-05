// Etat vide du kit (audit final B4) : mascotte + phrase + action. Un ecran vide
// ne doit jamais ressembler a un bug : on dit ce qui manque et on propose
// TOUJOURS une suite (bouton).
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Mascotte } from "../Mascotte";
import type { ExpressionMascotte } from "@/domain/mascotte";
import { KkButton } from "./Button";

export interface EmptyStateProps {
  /** Phrase principale (courte, au ton de l'enfant). */
  children: ReactNode;
  title?: ReactNode;
  expression?: ExpressionMascotte;
  /** Action proposee (« Choisir un chapitre »...). */
  actionLabel?: string;
  actionIcon?: LucideIcon;
  onAction?: () => void;
}

export function EmptyState({ children, title, expression = "lecture", actionLabel, actionIcon, onAction }: EmptyStateProps) {
  return (
    <div className="kk-parcours-vide kk-empty">
      <Mascotte expression={expression} taille={112} decorative />
      {title && <p className="kk-empty__title">{title}</p>}
      <p className="kk-empty__text">{children}</p>
      {actionLabel && onAction && (
        <KkButton variant="accent" size="big" icon={actionIcon} onClick={onAction}>
          {actionLabel}
        </KkButton>
      )}
    </div>
  );
}
