// Pave numerique UNIQUE de Kerskol (refonte phase 3) : remplace les trois copies
// quasi identiques de la seance (pave principal), du mini-pave (heure, fraction)
// et de la saisie decimale. Meme DOM, memes noms accessibles qu'avant (« 1 »...
// « 9 », « 0 », « Effacer », « Valider », « virgule ») : les tests et la voix
// ne voient aucune difference.
//
// Disposition (3 colonnes) :
//   1 2 3 / 4 5 6 / 7 8 9 / [gauche] 0 [droite]
//   - avec `onValidate` : [Effacer] 0 [Valider]  (pave principal de seance)
//   - sinon             : [extra ou vide] 0 [Effacer]  (mini-pave, decimal)
// Le pave ne decide rien : il remonte des touches. Le serveur reste seul juge.
import { Check, Delete } from "lucide-react";
import { cn } from "@/lib/utils";

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

export interface NumericPadExtraKey {
  /** Texte affiche sur la touche (ex. « , »). */
  label: string;
  /** Nom accessible (ex. « virgule »). */
  ariaLabel: string;
  onPress: () => void;
}

export interface NumericPadProps {
  onDigit: (d: string) => void;
  onDelete: () => void;
  /** Touche Valider (pave principal). Absente : Effacer passe a droite. */
  onValidate?: () => void;
  canValidate?: boolean;
  /** Touche en bas a gauche quand il n'y a pas de Valider (ex. virgule). */
  extraKey?: NumericPadExtraKey;
  /** "full" : pave principal ; "mini" : saisie secondaire (plus compact). */
  size?: "full" | "mini";
  className?: string;
}

export function NumericPad({
  onDigit,
  onDelete,
  onValidate,
  canValidate = true,
  extraKey,
  size = "full",
  className,
}: NumericPadProps) {
  const del = (
    <button type="button" className="kk-pad__key kk-pad__key--muted" onClick={onDelete} aria-label="Effacer">
      <Delete aria-hidden="true" />
    </button>
  );
  const zero = (
    <button type="button" className="kk-pad__key" onClick={() => onDigit("0")} aria-label="0">
      0
    </button>
  );
  return (
    <div className={cn("kk-pad", size === "mini" && "kk-pad--mini", className)}>
      {DIGITS.map((d) => (
        <button type="button" className="kk-pad__key" key={d} onClick={() => onDigit(d)} aria-label={d}>
          {d}
        </button>
      ))}
      {onValidate ? (
        <>
          {del}
          {zero}
          <button
            type="button"
            className="kk-pad__key kk-pad__key--validate"
            onClick={onValidate}
            disabled={!canValidate}
            aria-label="Valider"
          >
            <Check aria-hidden="true" />
          </button>
        </>
      ) : (
        <>
          {extraKey ? (
            <button type="button" className="kk-pad__key" onClick={extraKey.onPress} aria-label={extraKey.ariaLabel}>
              {extraKey.label}
            </button>
          ) : (
            <span aria-hidden="true" />
          )}
          {zero}
          {del}
        </>
      )}
    </div>
  );
}
