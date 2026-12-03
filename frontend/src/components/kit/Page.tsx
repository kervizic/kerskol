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
  /** Actions a droite (IconToolbar, compteur de graines...). Passent sous le
   *  titre quand la place manque, jamais en debordement horizontal. */
  actions?: ReactNode;
  className?: string;
}

/** En-tete d'ecran unique : [retour] [visuel] titre / sous-titre [actions]. */
export function ScreenHeader({ title, subtitle, onBack, backLabel, leading, actions, className }: ScreenHeaderProps) {
  return (
    <header className={cn("flex flex-wrap items-center gap-x-[var(--kk-space-3)] gap-y-[var(--kk-space-2)]", className)}>
      {onBack && <BackButton onClick={onBack} label={backLabel} />}
      {leading && (
        <span className="kk-screen-leading flex shrink-0 items-center">{leading}</span>
      )}
      <div className="min-w-0 flex-1 basis-[12rem]">
        <h1 className="kk-screen-title">{title}</h1>
        {subtitle && <p className="kk-screen-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="ml-auto flex max-w-full min-w-0 items-center">{actions}</div>}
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
