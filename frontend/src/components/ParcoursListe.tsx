// Liste des chapitres d'un parcours (Histoire, Géographie, Sciences) : écran
// partagé (refonte phase 3) au lieu de trois copies. En-tête du kit, chapitres
// en cartes (1 colonne sur téléphone, 2 ou 3 ensuite), repère « Terminé »,
// regroupement facultatif par thème et état vide explicatif.
import { typoAffichage } from "@/lib/typo";
import type { ReactNode } from "react";
import { Check, ChevronRight, type LucideIcon } from "lucide-react";
import { CardGrid, Page, ScreenHeader } from "@/components/kit";
import { Mascotte } from "./Mascotte";

export interface ChapitreResume {
  cle: string;
  theme: string;
  titre: string;
  personnage: string;
}

export interface ParcoursListeProps<C extends ChapitreResume> {
  titre: string;
  icone: LucideIcon;
  intro: ReactNode;
  chapitres: C[];
  onOuvrir: (c: C) => void;
  onExit: () => void;
  /** Chapitres déjà terminés (repère visuel + lecteur d'écran). */
  estFait?: (c: C) => boolean;
  /** Regroupe les chapitres par thème (ordre du catalogue). */
  parTheme?: boolean;
  /** Action supplémentaire sous l'intro (ex. « Voir ma frise »). */
  actions?: ReactNode;
}

function grouper<C extends ChapitreResume>(chapitres: C[]): Array<{ theme: string; chapitres: C[] }> {
  const out: Array<{ theme: string; chapitres: C[] }> = [];
  for (const c of chapitres) {
    const g = out.find((x) => x.theme === c.theme);
    if (g) g.chapitres.push(c);
    else out.push({ theme: c.theme, chapitres: [c] });
  }
  return out;
}

export function ParcoursListe<C extends ChapitreResume>({
  titre,
  icone: Icone,
  intro,
  chapitres,
  onOuvrir,
  onExit,
  estFait,
  parTheme = false,
  actions,
}: ParcoursListeProps<C>) {
  const groupes = parTheme ? grouper(chapitres) : [{ theme: "", chapitres }];
  const carte = (c: C) => {
    const fait = estFait?.(c) ?? false;
    return (
      <button key={c.cle} type="button" className="kk-chapitre" onClick={() => onOuvrir(c)}>
        <span className="kk-chapitre__texte">
          <span className="kk-chapitre__titre">{c.titre}</span>
          <span className="kk-chapitre__perso">{c.personnage}</span>
        </span>
        {fait ? (
          <span className="kk-chapitre__fait">
            <Check aria-hidden="true" /> Terminé
          </span>
        ) : (
          <ChevronRight className="kk-chapitre__fleche" aria-hidden="true" />
        )}
      </button>
    );
  };
  return (
    <Page width="page">
      <ScreenHeader
        onBack={onExit}
        backLabel="Retour à mon village"
        title={
          <span className="kk-parcours-titre">
            <Icone aria-hidden="true" /> {titre}
          </span>
        }
        subtitle={intro}
      />
      {actions}
      {chapitres.length === 0 ? (
        <div className="kk-parcours-vide">
          <Mascotte expression="lecture" taille={112} decorative />
          <p>Il n'y a pas encore de chapitre ici. Reviens plus tard&nbsp;!</p>
        </div>
      ) : (
        groupes.map((g) => (
          <section key={g.theme || "tous"} className="kk-parcours-groupe" aria-label={g.theme || undefined}>
            {g.theme && <h2 className="kk-parcours-groupe__titre">{typoAffichage(g.theme)}</h2>}
            <CardGrid min="18rem">{g.chapitres.map(carte)}</CardGrid>
          </section>
        ))
      )}
    </Page>
  );
}
