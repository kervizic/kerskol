// Editeur de MATIERES et SOUS-MATIERES, partage par l'ecran enfant (Village,
// section « Mes matieres ») et l'espace parent (par enfant). De gros
// interrupteurs avec une icone Lucide. On garantit cote client qu'AU MOINS une
// sous-matiere reste active (le serveur le refuse aussi, via regler_matieres).
//
// `onChange(matieres, domaines)` PERSISTE le reglage (RPC regler_matieres). Le
// composant est optimiste : il applique localement puis previent le parent.

import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import {
  MATIERES,
  auMoinsUneSousMatiere,
  sousMatieresVisibles,
} from "../domain/matieres";
import type { Classe } from "../lib/types";

function Interrupteur({
  actif,
  libelle,
  onToggle,
  gros,
  disabled,
  compact,
}: {
  actif: boolean;
  libelle: string;
  onToggle: () => void;
  gros?: boolean;
  disabled?: boolean;
  /** Espace parent : sous-matiere discrete (bordure fine, pas d'aplat orange)
   *  pour eviter le « mur orange » de 13 lignes (audit phase 1). */
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      className={`kk-matiere-switch${actif ? " kk-matiere-switch--on" : ""}${gros ? " kk-matiere-switch--gros" : ""}`}
      role="switch"
      aria-checked={actif}
      aria-label={libelle}
      disabled={disabled}
      onClick={onToggle}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        width: "100%",
        padding: gros ? "14px 18px" : "10px 14px",
        marginTop: compact ? 0 : 8,
        minHeight: compact ? 44 : undefined,
        borderRadius: 14,
        border: compact ? "1px solid" : "2px solid",
        borderColor: compact ? "var(--kk-border, #ccc)" : actif ? "var(--kk-accent)" : "var(--kk-border, #ccc)",
        background: compact ? "var(--kk-bg)" : actif ? "var(--kk-accent-soft, rgba(0,0,0,0.04))" : "transparent",
        color: "var(--kk-text)",
        fontFamily: "inherit",
        fontSize: gros ? "1.1rem" : "1rem",
        fontWeight: gros ? 700 : 500,
        cursor: disabled ? "default" : "pointer",
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <span>{libelle}</span>
      <span
        aria-hidden="true"
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: compact ? 26 : 34,
          height: compact ? 26 : 34,
          borderRadius: "50%",
          background: actif ? "var(--kk-accent)" : "var(--kk-border, #ddd)",
          color: actif ? "#fff" : "var(--kk-muted, #888)",
          flex: "0 0 auto",
        }}
      >
        {actif ? <Check size={compact ? 16 : 20} /> : <X size={compact ? 16 : 20} />}
      </span>
    </button>
  );
}

export function MatieresEditor({
  matieresActives,
  domainesActifs,
  classe,
  onChange,
  compact = false,
}: {
  matieresActives: string[];
  domainesActifs: string[];
  classe: Classe;
  onChange: (matieres: string[], domaines: string[]) => void;
  /** Presentation dense de l'espace parent (sous-matieres en grille). */
  compact?: boolean;
}) {
  const [mat, setMat] = useState<string[]>(matieresActives);
  const [dom, setDom] = useState<string[]>(domainesActifs);
  const [refus, setRefus] = useState(false);

  // Resynchronise si le profil change ailleurs (sauvegarde parent, etc.).
  useEffect(() => setMat(matieresActives), [matieresActives]);
  useEffect(() => setDom(domainesActifs), [domainesActifs]);

  // Applique un reglage SEULEMENT s'il reste au moins une sous-matiere jouable.
  function applique(nextMat: string[], nextDom: string[]) {
    if (!auMoinsUneSousMatiere(nextMat, nextDom)) {
      setRefus(true);
      return;
    }
    setRefus(false);
    setMat(nextMat);
    setDom(nextDom);
    onChange(nextMat, nextDom);
  }

  function toggleMatiere(code: string) {
    if (mat.includes(code)) {
      applique(mat.filter((c) => c !== code), dom);
    } else {
      // Reactiver une matiere reactive aussi ses sous-matieres VISIBLES pour la
      // classe (sinon rien a jouer).
      const m = MATIERES.find((mm) => mm.code === code);
      const def = m ? sousMatieresVisibles(m, classe).map((s) => s.domaine) : [];
      applique([...mat, code], Array.from(new Set([...dom, ...def])));
    }
  }

  function toggleDomaine(code: string) {
    const next = dom.includes(code) ? dom.filter((d) => d !== code) : [...dom, code];
    applique(mat, next);
  }

  return (
    <div className="kk-matieres-editor">
      {MATIERES.map((m) => {
        const matActif = mat.includes(m.code);
        return (
          <div key={m.code} style={{ marginTop: 14 }}>
            <Interrupteur
              gros
              actif={matActif}
              libelle={m.libelle}
              onToggle={() => toggleMatiere(m.code)}
            />
            {matActif && (
              <div
                style={
                  compact
                    ? { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(220px, 100%), 1fr))", gap: 8, marginTop: 8, paddingLeft: 12 }
                    : { paddingLeft: 16 }
                }
              >
                {sousMatieresVisibles(m, classe).map((s) => (
                  <Interrupteur
                    compact={compact}
                    key={s.domaine}
                    actif={dom.includes(s.domaine)}
                    libelle={s.libelle}
                    onToggle={() => toggleDomaine(s.domaine)}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })}
      {refus && (
        <p className="kk-muted" role="alert" style={{ marginTop: 10 }}>
          Il faut garder au moins une matière à travailler.
        </p>
      )}
    </div>
  );
}
