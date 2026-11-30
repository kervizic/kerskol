// <Mascotte expression="joie" /> : l'hermine de Kerskol (WebP + PNG de secours,
// 2 tailles). Toujours DECORATIVE pour le sens (le texte voisin porte le
// message) : alt descriptif par defaut, alt="" si `decorative`.
import { MASCOTTE, srcMascotte, type ExpressionMascotte } from "../domain/mascotte";

export function Mascotte({
  expression,
  taille = 96,
  decorative = false,
  className,
}: {
  expression: ExpressionMascotte;
  /** Cote affiche en px CSS (l'image est carree). */
  taille?: number;
  decorative?: boolean;
  className?: string;
}) {
  const fiche = MASCOTTE[expression];
  const srcSet = `${srcMascotte(expression, 256, "webp")} 256w, ${srcMascotte(expression, 512, "webp")} 512w`;
  return (
    <picture className={`kk-mascotte${className ? ` ${className}` : ""}`} data-expression={expression}>
      <source type="image/webp" srcSet={srcSet} sizes={`${taille}px`} />
      <img
        src={srcMascotte(expression, taille > 128 ? 512 : 256, "png")}
        alt={decorative ? "" : fiche.alt}
        width={taille}
        height={taille}
        decoding="async"
        draggable={false}
        style={{ width: taille, height: taille }}
      />
    </picture>
  );
}
