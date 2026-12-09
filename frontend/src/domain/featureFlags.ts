// Drapeaux de fonctionnalite (feature flags).
//
// Un drapeau permet de MASQUER une fonctionnalite qui n'est pas encore prete,
// SANS supprimer son code ni ses donnees : il suffit de repasser le drapeau a
// `true` pour la rendre de nouveau visible. Tant qu'il vaut `false`, la
// fonctionnalite n'apparait NULLE PART dans l'interface (ni cote enfant, ni
// cote parent, ni via une URL directe).
//
// DICTEE_PARENT : « Dictée avec papa ou maman ». Un parent lit des mots a voix
// haute et l'enfant les ecrit, avec un futur scan photo du cahier. Elle reste
// masquee tant que l'assistance par IA (reconnaissance de l'ecriture sur la
// photo) n'est pas en place. Le composant <DicteeMaitresse>, la RPC
// maitresse_dictee_enregistrer et l'historique restent intacts cote code et
// cote base ; seuls les points d'entree de l'interface sont caches.
export const FEATURE_DICTEE_PARENT = false;

// VILLAGE_DESSINE : le village dessine (11 batiments, un par matiere /
// activite, 4 etapes chacun). Repasser a `false` rend l'ANCIEN village (le
// « port des maths » et ses boutons) : son code est garde intact dans
// screens/Village.tsx, rien d'autre a changer.
export const FEATURE_VILLAGE_DESSINE = true;

// VILLAGE_SCENE : le village dessine affiche comme une vraie SCENE (paysage
// dessine, bourg, place, mer, chemins ; composant SceneVillage). Repasser a
// `false` rend la GRILLE de 4 colonnes (retour arriere immediat, rien d'autre a
// changer). Sans effet si FEATURE_VILLAGE_DESSINE vaut `false`.
export const FEATURE_VILLAGE_SCENE = true;
