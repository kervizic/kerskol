// Rangee de filtres (une seule valeur active) : pastilles @fluid, etat annonce
// par aria-pressed, cible de la zone (48 px enfant / 44 px parent). Sur
// telephone, la rangee defile horizontalement (une seule ligne) ; elle passe a
// la ligne a partir de 640 px.
import { Button as FluidButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FOCUS_RING } from "./Button";

export interface FilterChipsProps<T extends string> {
  /** Nom du groupe pour les lecteurs d'ecran (ex. « Filtrer les textes »). */
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
  className?: string;
}

export function FilterChips<T extends string>({ label, options, value, onChange, className }: FilterChipsProps<T>) {
  return (
    <div role="group" aria-label={label} className={cn(
        "flex gap-2 sm:flex-wrap",
        "max-sm:-mx-[var(--kk-gutter)] max-sm:overflow-x-auto max-sm:px-[var(--kk-gutter)] max-sm:py-1 max-sm:[scrollbar-width:none]",
        className,
      )}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <FluidButton
            key={o.id}
            type="button"
            variant="tertiary"
            aria-pressed={on}
            onClick={() => onChange(o.id)}
            className={cn(
              FOCUS_RING,
              "shrink-0 rounded-full px-4 font-bold",
              on
                ? "bg-[color:var(--kk-accent-soft)] text-[color:var(--kk-text)] shadow-[0_0_0_2px_var(--kk-accent)]"
                : "text-[color:var(--kk-text-2)]",
            )}
          >
            {o.label}
          </FluidButton>
        );
      })}
    </div>
  );
}
