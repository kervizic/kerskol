// Boutons du kit Kerskol, poses sur le Button @fluid (press, survol, chargement,
// focus) sans modifier le fichier installe : on ne fait que lui passer des
// variables et des classes.
//
// Variantes Kerskol -> @fluid :
//   accent    -> primary, fond = --kk-accent (orange, ou couleur de l'enfant)
//   secondary -> tertiary (contour discret)
//   quiet     -> ghost (sans fond)
//   danger    -> destructive
// Tailles : "default" (hauteur de controle de la zone : 48 px enfant, 44 px
// parent) et "big" (grand appel a l'action enfant, 1,5 x).
//
// Contraste : le fond d'accent est garanti >= 3:1 avec son texte (childColors),
// ce qui n'est suffisant que pour du GRAND texte. Le libelle accent est donc
// toujours gras et >= 19 px (seuil WCAG « grand texte » en gras).
import { forwardRef, type ComponentPropsWithoutRef } from "react";
import type { LucideIcon } from "lucide-react";
import { Button as FluidButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type KkButtonVariant = "accent" | "secondary" | "quiet" | "danger";
export type KkButtonSize = "default" | "big";

type FluidButtonProps = ComponentPropsWithoutRef<typeof FluidButton>;

export interface KkButtonProps extends Omit<FluidButtonProps, "variant" | "size" | "leadingIcon" | "trailingIcon"> {
  /** Icone avant le libelle (taille et alignement geres par @fluid). */
  icon?: LucideIcon;
  /** Icone apres le libelle (ex. fleche « suivant »). */
  trailingIcon?: LucideIcon;
  variant?: KkButtonVariant;
  size?: KkButtonSize;
  /** Pleine largeur (piles de boutons sur telephone). */
  block?: boolean;
}

const FLUID_VARIANT = {
  accent: "primary",
  secondary: "tertiary",
  quiet: "ghost",
  danger: "destructive",
} as const;

const VARIANT_CLASSES: Record<KkButtonVariant, string> = {
  // Le primary @fluid peint var(--foreground) et ecrit en text-background :
  // on rebranche ces deux variables sur l'accent, sur ce bouton seulement.
  accent:
    "[--foreground:var(--kk-accent)] [--background:var(--kk-on-accent)] text-[color:var(--kk-on-accent)] font-bold text-[length:max(19px,var(--fs-body))]",
  secondary: "font-bold",
  quiet: "font-bold text-[color:var(--kk-text-2)] hover:text-[color:var(--kk-text)]",
  danger: "font-bold",
};

// Desactive : @fluid passe a 50 % d'opacite, ce qui donnait sur l'accent un
// orange pale sous texte blanc illisible (audit phase 1). Ici : pleine opacite,
// fond pierre et texte secondaire, lisible dans les deux modes.
const DISABLED_CLASSES =
  "disabled:not-aria-busy:opacity-100 disabled:[--foreground:var(--kk-border)] disabled:[--background:var(--kk-text-2)] disabled:text-[color:var(--kk-text-2)]";

// Icones proportionnelles au texte (16 px fixes dans @fluid : trop petites
// dans un bouton enfant de 48 px).
const ICON_CLASSES = "[&_svg]:h-[1.15em] [&_svg]:w-[1.15em]";

// Focus clavier : anneau de 2 px (1 px dans @fluid, trop discret pour un enfant).
export const FOCUS_RING = "focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[color:var(--kk-bg)]";

const SIZE_CLASSES: Record<KkButtonSize, string> = {
  default: "",
  big: "h-[calc(var(--spacing)*13.5)] px-8 text-[length:max(19px,var(--fs-subtitle))] leading-[var(--lh-subtitle)]",
};

export const KkButton = forwardRef<HTMLButtonElement, KkButtonProps>(function KkButton(
  { variant = "secondary", size = "default", block = false, icon, trailingIcon, className, ...props },
  ref,
) {
  return (
    <FluidButton
      ref={ref}
      variant={FLUID_VARIANT[variant]}
      size="default"
      leadingIcon={icon}
      trailingIcon={trailingIcon}
      className={cn(ICON_CLASSES, FOCUS_RING, VARIANT_CLASSES[variant], DISABLED_CLASSES, SIZE_CLASSES[size], block && "w-full", className)}
      data-kk-variant={variant}
      {...props}
    />
  );
});
