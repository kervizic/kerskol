// Coquille d'ecran du kit Kerskol : mise en page adaptable telephone /
// tablette / ordinateur, en-tete d'ecran unique et bouton retour unique.
//
//   <Page zone="enfant" width="reading">
//     <ScreenHeader title="Bibliotheque" onBack={...} actions={<IconToolbar>...} />
//     ...
//   </Page>
//
// Points de rupture (tokens.css) : telephone < 640 px, tablette 640-1023 px,
// ordinateur >= 1024 px. Largeurs : reading 640 px (exercice, lecture),
// page 960 px, wide 1200 px (espace parent, grilles).
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { IconButton } from "./IconButton";
import { cn } from "@/lib/utils";

export type PageWidth = "reading" | "page" | "wide";
export type Zone = "enfant" | "parent";

const WIDTH: Record<PageWidth, string> = {
  reading: "max-w-[var(--kk-width-reading)]",
  page: "max-w-[var(--kk-width-page)]",
  wide: "max-w-[var(--kk-width-wide)]",
};

export interface PageProps {
  children: ReactNode;
  width?: PageWidth;
  /** Densite et echelle de texte : enfant (48 px, texte 18 px) ou parent
   *  (44 px, texte 16 px). */
  zone?: Zone;
  className?: string;
}

/** Contenu principal d'un ecran : landmark <main>, centre, marges fluides. */
export function Page({ children, width = "page", zone = "enfant", className }: PageProps) {
  return (
    <main
      data-kk-zone={zone}
      className={cn(
        "mx-auto flex w-full min-w-0 flex-col gap-[var(--kk-space-5)] px-[var(--kk-gutter)] pt-[var(--kk-space-4)] pb-[var(--kk-space-7)]",
        WIDTH[width],
        className,
      )}
    >
      {children}
    </main>
  );
}

/** Bouton retour UNIQUE de l'application (fleche, rond, nom « Retour » ou
 *  plus precis : « Retour au village »). */
export function BackButton({ onClick, label = "Retour" }: { onClick: () => void; label?: string }) {
  return <IconButton icon={ArrowLeft} label={label} onClick={onClick} tooltipSide="bottom" />;
}

export interface ScreenHeaderProps {
  title: ReactNode;
  /** Ligne d'explication sous le titre (consigne, contexte). */
  subtitle?: ReactNode;
  /** Affiche le bouton retour a gauche du titre. */
  onBack?: () => void;
  backLabel?: string;
  /** Element visuel avant le titre (emoji, avatar, mascotte). Il garde sa
   *  propre semantique : passer `decorative` / alt="" s'il n'apporte rien. */
  leading?: ReactNode;
  /** Actions a droite (IconToolbar, compteur de graines...). */
  actions?: ReactNode;
  /** Actions larges (plusieurs boutons) : sur telephone et tablette, elles
   *  passent sur leur propre ligne sous l'en-tete au lieu d'ecraser le titre. */
  actionsBelow?: boolean;
  className?: string;
}

/** En-tete d'ecran unique (grille) :
 *  - ordinateur / tablette : [retour] [visuel] titre        [actions]
 *                                     [visuel] sous-titre
 *  - telephone (< 640 px, audit final B1) : retour + titre + actions sur UNE
 *    ligne en haut (le retour est la ou le doigt l'attend), puis la mascotte en
 *    petit a cote du sous-titre. L'en-tete passe de ~250 px a ~130 px. */
export function ScreenHeader({ title, subtitle, onBack, backLabel, leading, actions, actionsBelow, className }: ScreenHeaderProps) {
  return (
    <header
      className={cn(
        "kk-screen-header",
        leading != null && "kk-screen-header--lead",
        actionsBelow && "kk-screen-header--actions-below",
        className,
      )}
    >
      {onBack && (
        <div className="kk-screen-header__back">
          <BackButton onClick={onBack} label={backLabel} />
        </div>
      )}
      {leading && <span className="kk-screen-leading kk-screen-header__lead">{leading}</span>}
      <h1 className="kk-screen-title kk-screen-header__title">{title}</h1>
      {subtitle && <p className="kk-screen-subtitle kk-screen-header__sub">{subtitle}</p>}
      {actions && <div className="kk-screen-header__actions">{actions}</div>}
    </header>
  );
}

/** Deux colonnes sur ordinateur (>= 1024 px), empilees en dessous.
 *  `aside` : navigation ou resume (enfants, filtres, progression). */
export function SplitLayout({
  aside,
  children,
  asideLabel,
  className,
}: {
  aside: ReactNode;
  children: ReactNode;
  /** Nom de la zone laterale pour les lecteurs d'ecran. */
  asideLabel: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid gap-[var(--kk-space-5)] lg:grid-cols-[minmax(240px,300px)_minmax(0,1fr)] lg:items-start",
        className,
      )}
    >
      <aside aria-label={asideLabel} className="min-w-0 lg:sticky lg:top-[var(--kk-space-4)]">
        {aside}
      </aside>
      <div className="flex min-w-0 flex-col gap-[var(--kk-space-5)]">{children}</div>
    </div>
  );
}

/** Grille de cartes qui s'adapte a la largeur : 1 colonne sur telephone,
 *  2 a 4 ensuite selon la place (largeur minimale d'une carte : `min`). */
export function CardGrid({
  children,
  min = "16rem",
  className,
}: {
  children: ReactNode;
  min?: string;
  className?: string;
}) {
  return (
    <div
      className={cn("grid gap-[var(--kk-space-4)]", className)}
      style={{ gridTemplateColumns: `repeat(auto-fill, minmax(min(${min}, 100%), 1fr))` }}
    >
      {children}
    </div>
  );
}
