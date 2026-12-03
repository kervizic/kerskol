// Bouton-icone du kit : cible carree = hauteur de controle de la zone (48 px
// enfant, 44 px parent), nom accessible OBLIGATOIRE, infobulle @fluid avec les
// memes mots (survol souris / focus clavier ; rien au toucher).
// Plusieurs boutons-icones cote a cote : les envelopper dans <IconToolbar>
// (une seule bulle qui glisse de bouton en bouton, TooltipGroup @fluid).
import { forwardRef, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Button as FluidButton } from "@/components/ui/button";
import { Tooltip, TooltipGroup } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { FOCUS_RING } from "./Button";

export interface IconButtonProps {
  /** Nom accessible ET texte de l'infobulle. */
  label: string;
  icon: LucideIcon;
  onClick?: () => void;
  /** "outline" : contour (barres d'outils) ; "quiet" : sans fond. */
  tone?: "outline" | "quiet";
  /** Etat enfonce (bascule active), annonce par aria-pressed. */
  pressed?: boolean;
  disabled?: boolean;
  /** Cote de l'infobulle (le meme pour tout un groupe). */
  tooltipSide?: "top" | "bottom" | "left" | "right";
  /** Libelle court VISIBLE a partir de la tablette (>= 768 px), masque sur
   *  telephone (l'icone seule reste, avec son nom accessible complet). Sert a
   *  distinguer deux boutons a icone proche (« Relire » / « Lecture auto »). */
  text?: string;
  className?: string;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, icon: Icon, onClick, tone = "outline", pressed, disabled, tooltipSide = "bottom", text, className },
  ref,
) {
  return (
    <Tooltip content={label} side={tooltipSide}>
      <FluidButton
        ref={ref}
        type="button"
        variant={tone === "outline" ? "tertiary" : "ghost"}
        size={text ? "default" : "icon"}
        aria-label={label}
        aria-pressed={pressed}
        active={pressed}
        disabled={disabled}
        onClick={onClick}
        className={cn(
          FOCUS_RING,
          "shrink-0 rounded-full text-[color:var(--kk-text)] [&_svg]:h-[calc(var(--spacing)*4.5)] [&_svg]:w-[calc(var(--spacing)*4.5)]",
          // Etat enfonce lisible (bascule active) : fond accent doux + contour accent.
          pressed && "bg-[color:var(--kk-accent-soft)] shadow-[0_0_0_2px_var(--kk-accent)]",
          // Avec libelle : carre sur telephone, pastille icone + texte ensuite.
          text && "w-[calc(var(--spacing)*9)] gap-2 p-0 font-bold md:w-auto md:px-4",
          disabled && "cursor-not-allowed",
          className,
        )}
      >
        <Icon aria-hidden="true" />
        {text && <span className="hidden md:ml-[0.45em] md:inline">{text}</span>}
      </FluidButton>
    </Tooltip>
  );
});

/** Rangee de boutons-icones : une seule infobulle qui glisse, retour a la ligne
 *  plutot que debordement sur petit ecran. */
export function IconToolbar({
  children,
  label,
  className,
}: {
  children: ReactNode;
  /** Nom de la barre pour les lecteurs d'ecran (role="toolbar"). */
  label: string;
  className?: string;
}) {
  return (
    <TooltipGroup>
      <div role="toolbar" aria-label={label} className={cn("flex flex-wrap items-center justify-end gap-2", className)}>
        {children}
      </div>
    </TooltipGroup>
  );
}
