// La SCENE du village : le decor dessine (DecorVillage) et, poses dessus, les
// 11 batiments a leur emplacement (domain/village/scenes/<format>.ts), chacun
// avec sa pancarte de bois (nom de la matiere + 4 points d'etape).
//
// - Format « paysage » (iPad couche, ordinateur) : toute la scene d'un coup.
// - Format « hauteur » (iPad debout, telephone) : le meme village compose en
//   hauteur, qu'on fait defiler verticalement (jamais horizontalement).
//
// Accessibilite : les batiments sont des boutons, dans l'ordre logique de la
// liste BATIMENTS (pas l'ordre d'affichage) ; nom = texte alternatif du dessin
// + matiere (+ « fermé »). Les pancartes sont un doublon visuel (aria-hidden)
// qu'on peut aussi toucher. L'ordre d'empilement (fond -> avant) passe par
// z-index, calcule depuis la position du pied.

import { useSyncExternalStore, type CSSProperties } from "react";
import { Lock } from "lucide-react";
import { Mascotte } from "../Mascotte";
import { boiteImage, zoneTactile, type FormatScene, type SceneVillage } from "../../domain/village/scene";
import { SCENES } from "../../domain/village/scenes";
import { ImageBatiment, PointsEtape } from "./ImageBatiment";
import { DecorVillage } from "./DecorVillage";
import type { BatimentVue } from "./useVillage";

// Paysage : ecran couche assez large pour la scene entiere.
export const MEDIA_PAYSAGE = "(orientation: landscape) and (min-width: 1000px)";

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

const pc = (v: number, total: number) => `${((v / total) * 100).toFixed(3)}%`;

function styleBouton(scene: SceneVillage, vue: BatimentVue): CSSProperties {
  const e = scene.batiments.find((b) => b.id === vue.def.id)!;
  const z = zoneTactile(e, scene);
  return {
    left: pc(z.x, scene.largeur),
    top: pc(z.y, scene.hauteur),
    width: pc(z.w, scene.largeur),
    height: pc(z.h, scene.hauteur),
    zIndex: Math.round(e.y),
  };
}

// Image placee DANS le bouton (coordonnees relatives a la zone a toucher).
function styleImage(scene: SceneVillage, vue: BatimentVue): CSSProperties {
  const e = scene.batiments.find((b) => b.id === vue.def.id)!;
  const z = zoneTactile(e, scene);
  const b = boiteImage(e, vue.etape);
  return {
    left: pc(b.x - z.x, z.w),
    top: pc(b.y - z.y, z.h),
    width: pc(b.w, z.w),
    height: pc(b.h, z.h),
  };
}

export function SceneVillageVue({
  batiments,
  format,
  onChoisir,
}: {
  batiments: BatimentVue[];
  format: FormatScene;
  onChoisir: (vue: BatimentVue) => void;
}) {
  const scene = SCENES[format];
  const m = scene.mascotte;
  return (
    <div
      className="kk-vs"
      data-format={format}
      data-testid="village-scene"
      style={{ aspectRatio: `${scene.largeur} / ${scene.hauteur}`, "--vs-ratio": scene.largeur / scene.hauteur } as CSSProperties}
    >
      <DecorVillage scene={scene} />

      <ul className="kk-vs-batiments" aria-label="Les bâtiments du village">
        {batiments.map((vue) => (
          <li key={vue.def.id}>
            <button
              type="button"
              className={`kk-vs-batiment kk-vd-batiment${vue.cible.ouvert ? "" : " kk-vd-batiment--ferme"}`}
              data-batiment={vue.def.id}
              data-etape={vue.etape}
              style={styleBouton(scene, vue)}
              onClick={() => onChoisir(vue)}
            >
              <ImageBatiment def={vue.def} etape={vue.etape} className="kk-vs-batiment__image" style={styleImage(scene, vue)} />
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
        ))}
      </ul>

      {/* Pancartes : au-dessus de tous les batiments, touchables aussi. */}
      <div className="kk-vs-pancartes" aria-hidden="true">
        {batiments.map((vue) => {
          const e = scene.batiments.find((b) => b.id === vue.def.id)!;
          return (
            <div
              key={vue.def.id}
              className={`kk-vs-pancarte${vue.cible.ouvert ? "" : " kk-vs-pancarte--fermee"}`}
              data-pancarte={vue.def.id}
              style={{ left: pc(e.x + e.pancarte.dx, scene.largeur), top: pc(e.y + e.pancarte.dy, scene.hauteur) }}
              onClick={() => onChoisir(vue)}
            >
              <span className="kk-vs-pancarte__planche">
                <span className="kk-vs-pancarte__nom">
                  {!vue.cible.ouvert && <Lock size={14} strokeWidth={2.6} className="kk-vs-pancarte__cadenas" />}
                  {vue.def.libelle}
                </span>
                <PointsEtape etape={vue.etape} />
              </span>
            </div>
          );
        })}
      </div>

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
