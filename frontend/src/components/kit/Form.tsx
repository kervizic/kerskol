// Controles de formulaire du kit, poses sur @fluid (Checkbox, Switch, Field,
// Input). Regle commune : TOUTE la ligne est la cible tactile, haute d'au moins
// une hauteur de controle (48 px enfant, 44 px parent), meme si la case ou
// l'interrupteur dessines sont plus petits.
import { useId, type ReactNode } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input, type InputProps } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { FOCUS_RING } from "./Button";

const ROW =
  "flex min-h-[calc(var(--spacing)*9)] w-full cursor-pointer items-center gap-[var(--kk-space-3)] rounded-[var(--kk-radius-sm)] px-[var(--kk-space-2)] py-[var(--kk-space-1)] transition-colors duration-80 hover:bg-hover";

export interface ChoiceCheckboxProps {
  label: ReactNode;
  /** Precision sous le libelle (ex. « bientot disponible »). */
  description?: ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

/** Case a cocher + libelle sur une ligne entierement cliquable (>= 44 px). */
export function ChoiceCheckbox({ label, description, checked, onCheckedChange, disabled, className }: ChoiceCheckboxProps) {
  const id = useId();
  const descId = description ? `${id}-desc` : undefined;
  return (
    <label
      htmlFor={id}
      className={cn(ROW, disabled && "cursor-not-allowed hover:bg-transparent", className)}
      data-disabled={disabled || undefined}
    >
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        aria-describedby={descId}
        className={cn(
          FOCUS_RING,
          "size-[calc(var(--spacing)*4.5)] rounded-[6px] border-2 border-[color:var(--kk-control-off)]",
          // Cochee : boite pleine a l'accent + coche claire (plus lisible pour
          // un enfant qu'une coche seule).
          "data-[state=checked]:bg-primary data-[state=checked]:border-transparent [&_svg]:text-[color:var(--kk-on-accent)]",
          "disabled:opacity-100 disabled:border-[color:var(--kk-border)] disabled:data-[state=checked]:bg-[color:var(--kk-border)]",
        )}
      />
      <span className="flex min-w-0 flex-col">
        <span className={cn("font-bold text-[color:var(--kk-text)]", disabled && "text-[color:var(--kk-text-2)]")}>{label}</span>
        {description && (
          <span id={descId} className="text-[length:var(--fs-caption)] leading-[var(--lh-caption)] text-[color:var(--kk-text-2)]">
            {description}
          </span>
        )}
      </span>
    </label>
  );
}

export interface SwitchRowProps {
  label: string;
  description?: ReactNode;
  checked: boolean;
  onToggle: () => void;
  disabled?: boolean;
  className?: string;
}

/** Interrupteur @fluid (glisser ou toucher) dans une ligne >= 44 px. */
export function SwitchRow({ label, description, checked, onToggle, disabled, className }: SwitchRowProps) {
  return (
    // --accent = rail eteint dans @fluid (couleur de surface par defaut :
    // invisible sur un panneau) -> gris pierre contraste.
    <div className={cn("flex flex-col justify-center [--accent:var(--kk-control-off)]", className)}>
      <Switch
        label={label}
        checked={checked}
        onToggle={onToggle}
        disabled={disabled}
        className="min-h-[calc(var(--spacing)*9)] rounded-[var(--kk-radius-sm)] font-bold hover:bg-hover"
      />
      {description && (
        // Aligne sous le libelle : marge du rang + rail (34 px) + espace.
        <p className="-mt-[var(--kk-space-1)] pb-[var(--kk-space-2)] pl-[calc(var(--spacing)*5+34px)] text-[length:var(--fs-caption)] leading-[var(--lh-caption)] text-[color:var(--kk-text-2)]">
          {description}
        </p>
      )}
    </div>
  );
}

export interface TextFieldProps extends Omit<InputProps, "id"> {
  label: ReactNode;
  /** Aide sous le champ. */
  hint?: ReactNode;
  /** Message d'erreur (affiche en rouge doux, annonce aux lecteurs d'ecran). */
  error?: string | null;
}

/** Libelle + champ + aide / erreur, relies pour les lecteurs d'ecran. */
export function TextField({ label, hint, error, className, ...input }: TextFieldProps) {
  const id = useId();
  return (
    <Field className={className} data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id} className="font-bold">
        {label}
      </FieldLabel>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        {...input}
        // Contour lisible sur un panneau (le filet @fluid --border faisait
        // ~1,1:1 sur la surface pierre ; ici >= 3:1, WCAG 1.4.11).
        className={cn(
          FOCUS_RING,
          "bg-[color:var(--kk-bg)] border-[color:var(--kk-control-off)] focus:border-[color:var(--kk-accent)] aria-invalid:border-[color:var(--kk-danger-text)]",
        )}
      />
      {hint && !error && <FieldDescription>{hint}</FieldDescription>}
      {error && <FieldError>{error}</FieldError>}
    </Field>
  );
}

/** Champ « minutes » du temps d'ecran (creation de profil + espace parent) :
 *  unite visible a cote du nombre (audit final A6 : « 20 » seul ne disait pas
 *  minutes ou heures). Les limites sont stockees en minutes (limite_*_min). */
export function MinutesField({
  value,
  onChange,
  per,
}: {
  value: string;
  onChange: (v: string) => void;
  per: "jour" | "semaine";
}) {
  return (
    <label className="kk-parent-minutes-row">
      <input
        className="kk-input kk-parent-minutes"
        type="number"
        min={1}
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={`Minutes par ${per}`}
      />
      <span className="kk-parent-minutes-unit" aria-hidden="true">
        minutes par {per}
      </span>
    </label>
  );
}
