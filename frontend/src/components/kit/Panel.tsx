// Panneau de contenu (section titree) et carte cliquable du kit.
// Panel : surface pierre, rayon Kerskol, titre h2 optionnel ; non interactif.
// Pour une carte ENTIEREMENT cliquable (choix d'un chapitre, d'un enfant...),
// utiliser Card @fluid (onClick + label) : survol fluide, focus, cible pleine.
import type { ReactNode } from "react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface PanelProps {
  title?: ReactNode;
  /** Texte d'aide sous le titre. */
  description?: ReactNode;
  /** Actions a droite du titre. */
  actions?: ReactNode;
  children: ReactNode;
  /** "surface" : fond pierre + bordure ; "plain" : sans fond (regroupement). */
  tone?: "surface" | "plain";
  className?: string;
}

export function Panel({ title, description, actions, children, tone = "surface", className }: PanelProps) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col gap-[var(--kk-space-4)]",
        tone === "surface" &&
          "rounded-[var(--kk-radius)] border border-[color:var(--kk-border)] bg-[color:var(--kk-surface)] p-[clamp(16px,3vw,24px)]",
        className,
      )}
    >
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-[var(--kk-space-3)]">
          <div className="min-w-0">
            {title && <h2 className="kk-panel-title">{title}</h2>}
            {description && <p className="kk-panel-desc">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-[var(--kk-space-2)]">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export interface ChoiceCardProps {
  title: ReactNode;
  description?: ReactNode;
  /** Visuel a gauche du titre (emoji, icone, vignette). */
  leading?: ReactNode;
  /** Nom accessible de la carte entiere (le titre n'est pas relie tout seul). */
  label: string;
  onClick: () => void;
  selected?: boolean;
  disabled?: boolean;
  className?: string;
}

/** Carte de choix ENTIEREMENT cliquable (chapitre, jeu, enfant) : Card @fluid
 *  (cible pleine, focus interieur, etat selectionne) avec un cadre visible au
 *  repos, indispensable au toucher ou il n'y a pas de survol pour la reveler. */
export function ChoiceCard({ title, description, leading, label, onClick, selected, disabled, className }: ChoiceCardProps) {
  return (
    <Card
      onClick={onClick}
      label={label}
      selected={selected}
      disabled={disabled}
      className={cn(
        "rounded-[var(--kk-radius)] border border-[color:var(--kk-border)] bg-[color:var(--kk-surface)] min-h-[calc(var(--spacing)*9)]",
        // Selection : contour accent + fond accent doux (le gris @fluid se
        // lisait comme « desactive »).
        selected && "border-[color:var(--kk-accent)] shadow-[0_0_0_1px_var(--kk-accent)] [--active:var(--kk-accent-soft)]",
        className,
      )}
    >
      <CardHeader>
        <div className="flex items-center gap-[var(--kk-space-3)]">
          {leading && (
            <span className="flex shrink-0 items-center" aria-hidden="true">
              {leading}
            </span>
          )}
          <div className="flex min-w-0 flex-col gap-[var(--kk-space-1)]">
            <CardTitle className="font-bold text-[color:var(--kk-text)]">{title}</CardTitle>
            {description && <CardDescription>{description}</CardDescription>}
          </div>
        </div>
      </CardHeader>
    </Card>
  );
}
