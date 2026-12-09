// La SCENE du village : le decor dessine (DecorVillage) et, poses dessus, les
// 11 batiments a leur emplacement (domain/village/scenes/<format>.ts).
//
// Le village est NU : aucune pancarte permanente. Toucher un batiment le
// souleve un peu et ouvre sa BULLE juste a cote (nom, matiere, « Étape 2 sur
// 4 », petite phrase, bouton « J'y vais ! »). Toucher ailleurs (ou Echap) la
// referme ; un seul batiment ouvert a la fois. Le bouton rond « ? » montre
// tous les noms quelques secondes ; a la premiere visite, ils s'affichent une
// fois tout seuls puis s'effacent.
//
// - Format « paysage » (iPad couche, ordinateur) : toute la scene d'un coup.
// - Format « hauteur » (iPad debout, telephone) : le meme village compose en
//   hauteur, qu'on fait defiler verticalement (jamais horizontalement).
//
// Accessibilite : les batiments sont des boutons (ordre logique de la liste
// BATIMENTS), nom = texte alternatif du dessin + matiere (+ « fermé »),
// aria-expanded / aria-controls vers la bulle ; la bulle est une fenetre non
// modale (role="dialog") qui prend le focus et le rend au batiment.

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { useReducedMotion } from "motion/react";
import { Lock, X } from "lucide-react";
import { Mascotte } from "../Mascotte";
import { NB_ETAPES, type BatimentId, type Destination } from "../../domain/village/batiments";
import { ancreBulle, boiteImage, zoneTactile, type FormatScene, type SceneVillage } from "../../domain/village/scene";
import { phraseProchaineEtape } from "../../domain/village/etapes";
import { SCENES } from "../../domain/village/scenes";
import { ImageBatiment, PointsEtape, libelleDestination } from "./ImageBatiment";
import { DecorVillage } from "./DecorVillage";
import type { BatimentVue } from "./useVillage";

// Paysage : ecran couche assez large pour la scene entiere.
export const MEDIA_PAYSAGE = "(orientation: landscape) and (min-width: 1000px)";

/** Duree d'affichage des noms (bouton « ? », premiere visite). */
export const DUREE_NOMS_MS = 4500;
/** Memoire « les noms ont deja ete montres une fois » (par appareil). */
export const CLE_NOMS_VUS = "kerskol_village_noms_vus";

function abonner(rappel: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia(MEDIA_PAYSAGE);
  mq.addEventListener?.("change", rappel);
  return () => mq.removeEventListener?.("change", rappel);
}

function formatCourant(): FormatScene {
  if (typeof window === "undefined" || !window.matchMedia) return "paysage";
  return window.matchMedia(MEDIA_PAYSAGE).matches ? "paysage" : "hauteur";
}

/** Format de scene adapte a l'ecran (suit la rotation de l'iPad). */
export function useFormatScene(): FormatScene {
  return useSyncExternalStore(abonner, formatCourant, () => "paysage");
}

function nomsDejaVus(): boolean {
  try {
    return window.localStorage.getItem(CLE_NOMS_VUS) === "1";
  } catch {
    return true; // stockage indisponible : on ne montre rien d'office
  }
}

function retenirNomsVus(): void {
  try {
    window.localStorage.setItem(CLE_NOMS_VUS, "1");
  } catch {
    /* stockage indisponible : sans gravite */
  }
}

const pc = (v: number, total: number) => `${((v / total) * 100).toFixed(3)}%`;

function emplacement(scene: SceneVillage, id: BatimentId) {
  return scene.batiments.find((b) => b.id === id)!;
}

function styleBouton(scene: SceneVillage, vue: BatimentVue, choisi: boolean): CSSProperties {
  const e = emplacement(scene, vue.def.id);
  const z = zoneTactile(e, scene);
  return {
    left: pc(z.x, scene.largeur),
    top: pc(z.y, scene.hauteur),
    width: pc(z.w, scene.largeur),
    height: pc(z.h, scene.hauteur),
    zIndex: choisi ? 4000 : Math.round(e.y),
  };
}

// Image placee DANS le bouton (coordonnees relatives a la zone a toucher).
function styleImage(scene: SceneVillage, vue: BatimentVue): CSSProperties {
  const e = emplacement(scene, vue.def.id);
  const z = zoneTactile(e, scene);
  const b = boiteImage(e, vue.etape);
  return {
    left: pc(b.x - z.x, z.w),
    top: pc(b.y - z.y, z.h),
    width: pc(b.w, z.w),
    height: pc(b.h, z.h),
  };
}

// --------------------------------------------------------------------------
// Bulle d'un batiment touche.

function Bulle({
  scene,
  vue,
  onFermer,
  onOuvrir,
}: {
  scene: SceneVillage;
  vue: BatimentVue;
  onFermer: (rendreFocus: boolean) => void;
  onOuvrir: (d: Destination) => void;
}) {
  const { def, etape, cible } = vue;
  const e = emplacement(scene, def.id);
  const a = ancreBulle(scene, e, etape);
  const ref = useRef<HTMLDivElement>(null);
  const titre = useId();
  const reduit = useReducedMotion() ?? false;
  // Decalage pour rester dans le cadre de la scene (mesure reelle).
  const [decal, setDecal] = useState<{ dx: number; dy: number } | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    const sc = el?.closest(".kk-vs");
    if (!el || !sc) return;
    const B = el.getBoundingClientRect();
    const S = sc.getBoundingClientRect();
    const m = 8;
    let dx = 0;
    let dy = 0;
    if (B.left < S.left + m) dx = S.left + m - B.left;
    else if (B.right > S.right - m) dx = S.right - m - B.right;
    if (B.top < S.top + m) dy = S.top + m - B.top;
    else if (B.bottom > S.bottom - m) dy = S.bottom - m - B.bottom;
    setDecal({ dx, dy });
  }, [def.id, etape, scene.format]);

  // Une fois placee : la bulle prend le focus (lecteurs d'ecran, clavier) et,
  // en hauteur, on la fait defiler a l'ecran si besoin.
  const placee = decal !== null;
  const format = scene.format;
  useEffect(() => {
    const el = ref.current;
    if (!el || !placee) return;
    el.focus({ preventScroll: true });
    if (format === "hauteur" && typeof el.scrollIntoView === "function") el.scrollIntoView({ block: "nearest", behavior: reduit ? "auto" : "smooth" });
  }, [placee, format, reduit]);

  const style = {
    left: pc(a.x, scene.largeur),
    top: pc(a.y, scene.hauteur),
    "--bulle-dx": `${decal?.dx ?? 0}px`,
    "--bulle-dy": `${decal?.dy ?? 0}px`,
    visibility: decal ? "visible" : "hidden",
  } as CSSProperties;

  return (
    <div
      ref={ref}
      id={`bulle-${def.id}`}
      className={`kk-vs-bulle kk-vs-bulle--${a.cote}${cible.ouvert ? "" : " kk-vs-bulle--fermee"}`}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titre}
      tabIndex={-1}
      style={style}
      data-bulle={def.id}
      onKeyDown={(ev) => {
        if (ev.key === "Escape") {
          ev.stopPropagation();
          onFermer(true);
        }
      }}
    >
      <span className="kk-vs-bulle__pointe" aria-hidden="true" />
      <button type="button" className="kk-vs-bulle__fermer" aria-label="Fermer" onClick={() => onFermer(true)}>
        <X size={18} strokeWidth={2.6} />
      </button>
      <h2 id={titre} className="kk-vs-bulle__titre">
        {!cible.ouvert && <Lock size={16} strokeWidth={2.6} aria-label="fermé" />}
        {def.libelle}
      </h2>
      <p className="kk-vs-bulle__nom">{def.nom}</p>
      <div className="kk-vs-bulle__etape">
        <PointsEtape etape={etape} />
        <span>
          Étape {etape} sur {NB_ETAPES}
        </span>
      </div>
      <p className="kk-vs-bulle__phrase">{cible.ouvert ? phraseProchaineEtape(def, etape, vue.manque) : cible.raison}</p>
      {cible.ouvert && (
        <button type="button" className="kk-btn kk-btn--accent kk-btn--block kk-vs-bulle__aller" onClick={() => onOuvrir(cible.destination)}>
          {libelleDestination(cible.destination)}
        </button>
      )}
    </div>
  );
}

// --------------------------------------------------------------------------

export function SceneVillageVue({
  batiments,
  format,
  onOuvrir,
}: {
  batiments: BatimentVue[];
  format: FormatScene;
  onOuvrir: (d: Destination) => void;
}) {
  const scene = SCENES[format];
  const m = scene.mascotte;
  const [choisi, setChoisi] = useState<BatimentId | null>(null);
  const [noms, setNoms] = useState(false);
  const minuterie = useRef<number | undefined>(undefined);
  const racine = useRef<HTMLDivElement>(null);

  const montrerNoms = useCallback(() => {
    setNoms(true);
    window.clearTimeout(minuterie.current);
    minuterie.current = window.setTimeout(() => setNoms(false), DUREE_NOMS_MS);
  }, []);

  // Premiere visite : les noms s'affichent une fois, puis s'effacent.
  useEffect(() => {
    if (nomsDejaVus()) return;
    retenirNomsVus();
    montrerNoms();
  }, [montrerNoms]);
  useEffect(() => () => window.clearTimeout(minuterie.current), []);

  const fermer = useCallback((rendreFocus: boolean) => {
    setChoisi((id) => {
      if (id && rendreFocus) {
        const b = racine.current?.querySelector<HTMLButtonElement>(`.kk-vs-batiment[data-batiment="${id}"]`);
        window.setTimeout(() => b?.focus(), 0);
      }
      return null;
    });
  }, []);

  // Echap ferme la bulle meme si le focus est ailleurs dans la page.
  useEffect(() => {
    if (!choisi) return;
    const surTouche = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") fermer(true);
    };
    document.addEventListener("keydown", surTouche);
    return () => document.removeEventListener("keydown", surTouche);
  }, [choisi, fermer]);

  const vueChoisie = choisi ? batiments.find((b) => b.def.id === choisi) : undefined;

  return (
    <div
      ref={racine}
      className={`kk-vs${choisi ? " kk-vs--choix" : ""}`}
      data-format={format}
      data-testid="village-scene"
      style={{ aspectRatio: `${scene.largeur} / ${scene.hauteur}`, "--vs-ratio": scene.largeur / scene.hauteur } as CSSProperties}
      onClick={(ev) => {
        // Toucher ailleurs (decor, mascotte) referme la bulle.
        if (!(ev.target as HTMLElement).closest(".kk-vs-batiment, .kk-vs-bulle, .kk-vs-outils, .kk-vs-nom")) fermer(false);
      }}
    >
      <DecorVillage scene={scene} />

      <div className="kk-vs-outils">
        <button
          type="button"
          className="kk-vs-noms-bouton"
          aria-pressed={noms}
          aria-label="Voir les noms des bâtiments"
          title="Voir les noms"
          onClick={() => (noms ? setNoms(false) : montrerNoms())}
        >
          ?
        </button>
      </div>

      <ul className="kk-vs-batiments" aria-label="Les bâtiments du village">
        {batiments.map((vue) => {
          const estChoisi = choisi === vue.def.id;
          return (
            <li key={vue.def.id}>
              <button
                type="button"
                className={`kk-vs-batiment kk-vd-batiment${vue.cible.ouvert ? "" : " kk-vd-batiment--ferme"}${estChoisi ? " kk-vs-batiment--choisi" : ""}`}
                data-batiment={vue.def.id}
                data-etape={vue.etape}
                aria-expanded={estChoisi}
                aria-controls={estChoisi ? `bulle-${vue.def.id}` : undefined}
                style={styleBouton(scene, vue, estChoisi)}
                onClick={() => (estChoisi ? fermer(false) : setChoisi(vue.def.id))}
              >
                <ImageBatiment def={vue.def} etape={vue.etape} sol className="kk-vs-batiment__image" style={styleImage(scene, vue)} />
                <span className="sr-only">
                  {` ${vue.def.libelle}`}
                  {vue.cible.ouvert ? "" : ", fermé"}
                </span>
                {!vue.cible.ouvert && (
                  <span className="kk-vs-cadenas" aria-hidden="true">
                    <Lock strokeWidth={2.6} />
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {/* Noms (bouton « ? » / premiere visite) : doublon visuel, touchable. */}
      {noms && (
        <div className="kk-vs-noms" aria-hidden="true">
          {batiments.map((vue) => {
            const e = emplacement(scene, vue.def.id);
            return (
              <button
                type="button"
                tabIndex={-1}
                key={vue.def.id}
                className={`kk-vs-nom${vue.cible.ouvert ? "" : " kk-vs-nom--ferme"}`}
                data-nom={vue.def.id}
                style={{ left: pc(e.x + e.pancarte.dx, scene.largeur), top: pc(e.y + e.pancarte.dy, scene.hauteur) }}
                onClick={() => setChoisi(vue.def.id)}
              >
                {!vue.cible.ouvert && <Lock size={13} strokeWidth={2.8} />}
                {vue.def.libelle}
              </button>
            );
          })}
        </div>
      )}

      {vueChoisie && (
        <Bulle
          key={vueChoisie.def.id}
          scene={scene}
          vue={vueChoisie}
          onFermer={fermer}
          onOuvrir={(d) => {
            setChoisi(null);
            onOuvrir(d);
          }}
        />
      )}

      <div
        className="kk-vs-mascotte"
        style={{
          left: pc(m.x - m.taille / 2, scene.largeur),
          top: pc(m.y - m.taille, scene.hauteur),
          width: pc(m.taille, scene.largeur),
          zIndex: Math.round(m.y),
        }}
      >
        <Mascotte expression="coucou" taille={128} decorative />
      </div>
    </div>
  );
}
