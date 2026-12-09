// Les compositions du village, une par format d'ecran.
import type { FormatScene, SceneVillage } from "../scene";
import { SCENE_HAUTEUR } from "./hauteur";
import { SCENE_PAYSAGE } from "./paysage";

export const SCENES: Record<FormatScene, SceneVillage> = {
  paysage: SCENE_PAYSAGE,
  hauteur: SCENE_HAUTEUR,
};
