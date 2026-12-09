// Image d'un batiment (avec repli dessine si l'image manque ou ne charge pas),
// points d'etape et libelle du bouton d'entree : partages par la scene, la
// grille, la fiche et la fete.

import { useEffect, useState, type CSSProperties } from "react";
import { imageBatiment, imageBatimentSol, NB_ETAPES, texteAlternatif, type BatimentDef, type Destination } from "../../domain/village/batiments";

export function libelleDestination(d: Destination): string {
  switch (d.vers) {
    case "bibliotheque":
      return "Ouvrir la bibliothèque";
    case "maison-jeux":
      return "Aller jouer";
    case "defi":
      return "Lancer un défi";
    default:
      return "J'y vais !";
  }
}

export function ImageBatiment({
  def,
  etape,
  className,
  eager,
  style,
  sol,
}: {
  def: BatimentDef;
  etape: number;
  className?: string;
  eager?: boolean;
  style?: CSSProperties;
  /** Variante « posee au sol » (scene du village : sans galette d'herbe). */
  sol?: boolean;
}) {
  const src = sol ? imageBatimentSol(def.id, etape) : imageBatiment(def.id, etape);
  const [ko, setKo] = useState(false);
  useEffect(() => setKo(false), [src]);
  const alt = texteAlternatif(def, etape);
  if (!src || ko) {
    return (
      <span role="img" aria-label={alt} className={`kk-vd-repli ${className ?? ""}`} style={style} data-batiment={def.id}>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <ellipse cx="50" cy="82" rx="40" ry="11" fill="#9BCB6B" stroke="#2b2b2b" strokeWidth="3" />
          <path d="M26 78V46h48v32z" fill="#F3E2C2" stroke="#2b2b2b" strokeWidth="3" strokeLinejoin="round" />
          <path d="M20 48L50 22l30 26z" fill="#D9A441" stroke="#2b2b2b" strokeWidth="3" strokeLinejoin="round" />
          <rect x="44" y="60" width="12" height="18" rx="5" fill="#8D5A3B" stroke="#2b2b2b" strokeWidth="2.5" />
        </svg>
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      width={512}
      height={512}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      className={className}
      style={style}
      onError={() => setKo(true)}
    />
  );
}

export function PointsEtape({ etape, grand }: { etape: number; grand?: boolean }) {
  return (
    <span className={`kk-vd-points${grand ? " kk-vd-points--grand" : ""}`} aria-hidden="true">
      {Array.from({ length: NB_ETAPES }, (_, i) => (
        <span key={i} className={i < etape ? "kk-vd-point kk-vd-point--plein" : "kk-vd-point"} />
      ))}
    </span>
  );
}
