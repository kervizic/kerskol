// Page « Bibliothèque » (lot 0060). Liste des textes du domaine public intégrés
// à Kerskol, regroupés par auteur. LECTURE SILENCIEUSE (décision Manu) : gros
// caractères, police lisible, interligne large. Chaque texte est présenté avec
// son auteur, son œuvre et la mention « domaine public ».
//
// Pas d'audio pour l'instant : un emplacement « Écouter » est prévu (bouton
// DÉSACTIVÉ et MASQUÉ) pour la future voix de Manu et les enregistrements
// LibriVox (champ librivoxUrl). Il reste dans le DOM mais n'est pas affiché.
//
// Refonte phase 3 : grille de couvertures, filtres par thème, repère « déjà
// lu » (mémorisé sur l'appareil seulement), bouton retour unique du kit.

import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import { BIBLIOTHEQUE, BIBLIO_AUTEURS, type BiblioTexte } from "../domain/francais/bibliotheque";
import { CLASSE_DISPONIBLE, type Profil } from "../lib/types";
import { LecteurRythme } from "../components/LecteurRythme";
import { Mascotte } from "../components/Mascotte";
import { BackButton, CardGrid, FilterChips, Page, ScreenHeader } from "@/components/kit";
import {
  FILTRES_BIBLIO,
  couvertureTexte,
  filtrerTextes,
  lireTextesLus,
  marquerTexteLu,
  type FiltreBiblio,
} from "../components/biblio/biblio";

interface Props {
  onExit: () => void;
  // Profil enfant courant : fournit la classe (mode de lecture par defaut) et
  // l'id (reglages memorises par profil). Optionnel (page accessible en espace
  // parent) : a defaut, classe disponible (CE2) + reglages « invite ».
  profil?: Profil;
}

function Lecture({
  texte,
  onBack,
  profilId,
  classe,
}: {
  texte: BiblioTexte;
  onBack: () => void;
  profilId: string;
  classe: string;
}) {
  return (
    <Page width="reading" className="kk-biblio">
      <div className="kk-biblio__nav">
        <BackButton onClick={onBack} label="Tous les textes" />
        <span className="kk-biblio__nav-label" aria-hidden="true">Tous les textes</span>
      </div>

      <header className="kk-biblio__head">
        <h1 className="kk-biblio__titre">{texte.titre}</h1>
        <p className="kk-biblio__credit kk-muted">
          {texte.auteur}
          {texte.oeuvre ? <> · <em>{texte.oeuvre}</em></> : null}
        </p>
        {texte.raccourci ? (
          <p className="kk-biblio__raccourci kk-muted">
            Extrait raccourci de <em>{texte.oeuvre}</em>, {texte.auteur}.
          </p>
        ) : null}
        <p className="kk-biblio__dp">Domaine public</p>
      </header>

      {/* Lecture rythmee : controles + texte interactif si audio+timings, sinon
          rendu statique (le composant decide selon le manifeste). */}
      <LecteurRythme texte={texte} profilId={profilId} classe={classe} />

      {texte.glossaire.length > 0 && (
        <details className="kk-biblio__gloss">
          <summary className="kk-btn">Mots difficiles</summary>
          <ul className="kk-biblio__gloss-list">
            {texte.glossaire.map((g, i) => (
              <li key={i}><strong>{g.mot}</strong> : {g.sens}</li>
            ))}
          </ul>
        </details>
      )}

      <p className="kk-biblio__source kk-muted">
        Texte du domaine public.{" "}
        <a href={texte.url} target="_blank" rel="noopener noreferrer">Source</a>
      </p>
    </Page>
  );
}

// Ordre d'affichage : par auteur (comme avant), puis ordre du catalogue.
const TEXTES_ORDONNES: BiblioTexte[] = BIBLIO_AUTEURS.flatMap((a) => BIBLIOTHEQUE.filter((t) => t.auteur === a));

function Couverture({ texte, lu, onOpen }: { texte: BiblioTexte; lu: boolean; onOpen: () => void }) {
  const c = couvertureTexte(texte);
  // Image declaree mais illisible (fichier abime) : on retombe sur le repli.
  const [imageKo, setImageKo] = useState(false);
  const image = c.image && !imageKo ? c.image : null;
  return (
    <button
      type="button"
      className="kk-biblio-carte"
      onClick={onOpen}
      style={{ ["--kk-cover" as string]: c.fond, ["--kk-cover-ink" as string]: c.encre }}
    >
      <span className={`kk-biblio-carte__cover${image ? " kk-biblio-carte__cover--image" : ""}`} aria-hidden="true">
        {image ? (
          <img src={image} alt={texte.titre} width={512} height={512} loading="lazy" decoding="async" onError={() => setImageKo(true)} />
        ) : (
          <span className="kk-biblio-carte__initiale">{c.initiale}</span>
        )}
        {lu && (
          <span className="kk-biblio-carte__lu">
            <Check aria-hidden="true" /> Déjà lu
          </span>
        )}
      </span>
      <span className="kk-biblio-carte__texte">
        <span className="kk-biblio-carte__titre">{texte.titre}</span>
        <span className="kk-biblio-carte__auteur">{texte.auteur}</span>
        {lu && <span className="sr-only">, déjà lu</span>}
      </span>
    </button>
  );
}

export function Bibliotheque({ onExit, profil }: Props) {
  const [ouvert, setOuvert] = useState<BiblioTexte | null>(null);
  const profilId = profil?.id ?? "invite";
  const classe = profil?.classe ?? CLASSE_DISPONIBLE;
  const [lus, setLus] = useState<Set<string>>(() => lireTextesLus(profilId));
  const [filtre, setFiltre] = useState<FiltreBiblio>("tous");
  const visibles = useMemo(() => filtrerTextes(TEXTES_ORDONNES, filtre, lus), [filtre, lus]);

  const ouvrir = (t: BiblioTexte) => {
    setLus(marquerTexteLu(profilId, t.id));
    setOuvert(t);
    window.scrollTo?.({ top: 0 });
  };

  if (ouvert) {
    return (
      <Lecture
        texte={ouvert}
        onBack={() => setOuvert(null)}
        profilId={profilId}
        classe={classe}
      />
    );
  }

  return (
    <Page width="wide" className="kk-biblio-liste">
      <ScreenHeader
        onBack={onExit}
        leading={<Mascotte expression="lecture" taille={88} />}
        title="Bibliothèque"
        subtitle="Des histoires, des fables et des poésies à lire tranquillement. Tous ces textes sont dans le domaine public."
      />
      <FilterChips label="Filtrer les textes" options={FILTRES_BIBLIO} value={filtre} onChange={setFiltre} />
      <p className="kk-biblio-compte" aria-live="polite">
        {visibles.length} texte{visibles.length > 1 ? "s" : ""}
        {lus.size > 0 ? ` · ${lus.size} déjà lu${lus.size > 1 ? "s" : ""}` : ""}
      </p>
      {visibles.length === 0 ? (
        <div className="kk-biblio-vide">
          <Mascotte expression="bravo" taille={112} decorative />
          <p>Tu as déjà lu tous les textes. Bravo&nbsp;! Tu peux les relire quand tu veux.</p>
        </div>
      ) : (
        <CardGrid min="10.5rem">
          {visibles.map((t) => (
            <Couverture key={t.id} texte={t} lu={lus.has(t.id)} onOpen={() => ouvrir(t)} />
          ))}
        </CardGrid>
      )}
    </Page>
  );
}

export default Bibliotheque;
