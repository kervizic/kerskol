// Scene du village, format EN HAUTEUR (iPad debout, telephone) : le meme
// village compose en hauteur, qu'on fait defiler verticalement. La foret, le
// moulin (et son verger) et le chateau en haut, le bourg et sa place au
// milieu, la mer en bas (quai, port, phare sur son rocher). La riviere
// descend le long du bord droit jusqu'a la mer (pont de pierre, lavoir).
// Coordonnees : viewBox 1000 x 2900 (voir domain/village/scene.ts).

import type { SceneVillage } from "../scene";

export const SCENE_HAUTEUR: SceneVillage = {
  format: "hauteur",
  largeur: 1000,
  hauteur: 2900,
  largeurMinPx: 360,
  batiments: [
    { id: "ecole", x: 250, y: 1530, taille: 380, pancarte: { dx: 0, dy: 14 }, sol: "terre" },
    { id: "epicerie", x: 262, y: 1950, taille: 380, pancarte: { dx: 0, dy: 14 }, sol: "pave" },
    { id: "phare", x: 720, y: 2744, taille: 400, pancarte: { dx: 0, dy: 12 }, sol: "rocher" },
    { id: "mairie", x: 640, y: 990, taille: 400, pancarte: { dx: 0, dy: 14 }, sol: "pave" },
    { id: "bibliotheque", x: 765, y: 1512, taille: 360, pancarte: { dx: 0, dy: 14 }, sol: "pave" },
    { id: "kiosque", x: 762, y: 2336, taille: 340, pancarte: { dx: 0, dy: -60 }, sol: "herbe" },
    { id: "horloge", x: 215, y: 1018, taille: 340, pancarte: { dx: 0, dy: 14 }, sol: "pave" },
    { id: "poste", x: 772, y: 1928, taille: 330, pancarte: { dx: 0, dy: 14 }, sol: "pave" },
    { id: "moulin", x: 250, y: 528, taille: 380, pancarte: { dx: 0, dy: 14 }, sol: "herbe" },
    { id: "chateau", x: 712, y: 478, taille: 430, pancarte: { dx: 0, dy: 14 }, sol: "terre" },
    { id: "port", x: 300, y: 2502, taille: 370, pancarte: { dx: 0, dy: 10 }, sol: "quai" },
  ],
  mascotte: { x: 640, y: 1262, taille: 150 },
  decor: {
    trait: 5,
    largeurRoute: 46,
    ciel: 92,
    soleil: { x: 760, y: 40 },
    lointains: ["M 0 96 C 90 54 200 58 300 86 C 400 54 520 52 620 88 C 720 60 840 56 1000 82 L 1000 140 L 0 140 Z"],
    collines: [
      { d: "M 0 170 C 160 120 330 116 500 150 C 660 118 840 114 1000 140 L 1000 360 L 0 360 Z", teinte: "#A7D08A" },
      { d: "M 470 640 C 500 400 600 250 730 240 C 860 232 960 300 1000 330 L 1000 660 C 820 690 620 680 470 640 Z", teinte: "#C6E49E" },
      { d: "M 0 700 L 0 330 C 100 284 200 276 280 290 C 380 316 450 420 470 530 C 480 610 450 680 400 710 C 260 740 100 730 0 700 Z", teinte: "#C2E29A" },
    ],
    mer: "M 0 2486 C 150 2494 300 2504 450 2518 C 600 2532 760 2546 860 2536 C 920 2530 970 2518 1000 2508 L 1000 2900 L 0 2900 Z",
    plage: "M 0 2456 C 150 2464 300 2474 450 2488 C 600 2502 760 2516 860 2506 C 920 2500 970 2488 1000 2478 L 1000 2900 L 0 2900 Z",
    ilots: [{ cx: 720, cy: 2762, rx: 180, ry: 64 }],
    riviere: {
      points: [
        [478, 120],
        [468, 330],
        [500, 580],
        [620, 690],
        [800, 742],
        [920, 820],
        [952, 1000],
        [948, 1300],
        [962, 1650],
        [948, 2000],
        [960, 2300],
        [952, 2520],
      ],
      largeur: 54,
    },
    ponts: [{ x: 836, y: 760, angle: 62, longueur: 112, largeur: 58, pierre: true }],
    routes: [
      // place -> mairie
      [
        [560, 1160],
        [610, 1070],
        [640, 992],
      ],
      // place -> horloge
      [
        [330, 1180],
        [262, 1100],
        [215, 1020],
      ],
      // place -> ecole
      [
        [322, 1300],
        [272, 1420],
        [252, 1532],
      ],
      // place -> bibliotheque
      [
        [680, 1300],
        [742, 1420],
        [765, 1514],
      ],
      // place -> chateau (par le pont de pierre)
      [
        [680, 1190],
        [860, 1090],
        [900, 920],
        [862, 800],
        [836, 760],
        [790, 650],
        [714, 480],
      ],
      // horloge -> moulin
      [
        [215, 1020],
        [100, 910],
        [80, 770],
        [140, 630],
        [250, 530],
      ],
      // rue commercante : place -> port
      [
        [500, 1335],
        [505, 1600],
        [500, 1800],
        [510, 2050],
        [480, 2250],
        [410, 2420],
        [302, 2502],
      ],
      // epicerie
      [
        [503, 1890],
        [380, 1930],
        [264, 1952],
      ],
      // poste
      [
        [502, 1850],
        [640, 1890],
        [772, 1930],
      ],
      // kiosque
      [
        [505, 2130],
        [640, 2240],
        [762, 2338],
      ],
    ],
    digue: [
      [302, 2504],
      [420, 2580],
      [560, 2700],
      [680, 2740],
      [720, 2748],
    ],
    ponton: { x: 110, y: 2496, longueur: 150, angle: 88 },
    place: { cx: 500, cy: 1240, rx: 225, ry: 96 },
    parc: { cx: 762, cy: 2330, rx: 215, ry: 110 },
    quai: [
      [60, 2478],
      [260, 2488],
      [480, 2508],
      [486, 2536],
      [260, 2520],
      [60, 2508],
    ],
    champs: [
      { points: [[10, 200], [130, 186], [140, 260], [14, 276]], teinte: "#F3DC8E" },
      { points: [[140, 186], [270, 178], [280, 250], [146, 260]], teinte: "#D3E99E" },
      { points: [[14, 282], [142, 266], [150, 330], [18, 346]], teinte: "#EBC98A" },
      { points: [[860, 190], [1000, 180], [1000, 250], [870, 260]], teinte: "#F0C987" },
    ],
    forets: [
      { x0: 290, x1: 860, y: 170, s: 0.9, rangs: 2 },
    ],
    maisons: [
      { x: 430, y: 1700, s: 0.72, toit: "chaume", mur: "creme", fumee: true },
      { x: 610, y: 1650, s: 0.66, toit: "ardoise", mur: "blanc", sens: -1 },
      { x: 120, y: 2110, s: 0.7, toit: "tuile", mur: "creme", fumee: true },
      { x: 560, y: 2140, s: 0.62, toit: "ardoise", mur: "pierre" },
      { x: 70, y: 1170, s: 0.6, toit: "ardoise", mur: "blanc", fumee: true },
      { x: 880, y: 640, s: 0.6, toit: "chaume", mur: "pierre", sens: -1 },
      { x: 400, y: 900, s: 0.62, toit: "tuile", mur: "blanc", fumee: true },
      { x: 950, y: 2440, s: 0.6, toit: "ardoise", mur: "blanc", sens: -1 },
    ],
    jardins: [{ x: 600, y: 1740, w: 110, h: 48 }],
    murets: [],
    lavoir: { x: 878, y: 1200, s: 0.9 },
    vergers: [{ x: 30, y: 590, cols: 2, rows: 2, pas: 70 }],
    moutons: [
      { x: 380, y: 720, s: 1 },
      { x: 432, y: 752, s: 0.9, sens: -1 },
      { x: 352, y: 776, s: 0.85 },
    ],
    linges: [{ a: [380, 2120], b: [470, 2126] }],
    drapeaux: [
      { x: 200, y: 2490, s: 1, c: "#F28B6C" },
      { x: 470, y: 2512, s: 0.9, c: "#7FD3F7" },
    ],
    arbres: [
      { x: 60, y: 1700, s: 1.1, v: 1 }, { x: 420, y: 2040, s: 0.9 }, { x: 60, y: 2280, s: 1.1, v: 2 },
      { x: 930, y: 2120, s: 0.9 }, { x: 420, y: 860, s: 1.0, v: 2 }, { x: 905, y: 1110, s: 0.9, v: 1 },
      { x: 430, y: 160, s: 0.9, v: 1 }, { x: 950, y: 300, s: 0.9, v: 2 }, { x: 620, y: 2050, s: 0.8, v: 1 },
      { x: 60, y: 1380, s: 0.9 }, { x: 900, y: 1760, s: 0.8, v: 2 }, { x: 320, y: 880, s: 0.8, v: 1 },
      { x: 120, y: 860, s: 0.85, v: 2 }, { x: 580, y: 700, s: 0.7 },
    ],
    haies: [
      [
        [30, 360],
        [110, 352],
      ],
    ],
    fleurs: [
      { x: 330, y: 1230, c: "#F48FB1" }, { x: 680, y: 1180, c: "#FFD54F" }, { x: 350, y: 1310, c: "#90CAF9" },
      { x: 660, y: 1320, c: "#F48FB1" }, { x: 600, y: 2350, c: "#FFD54F" }, { x: 920, y: 2340, c: "#F48FB1" },
      { x: 420, y: 1640, c: "#90CAF9" }, { x: 580, y: 1590, c: "#FFD54F" },
    ],
    barrieres: [
      [
        [30, 340],
        [170, 320],
        [300, 310],
      ],
    ],
    bancs: [
      { x: 400, y: 1176, s: 1.3 },
      { x: 600, y: 1176, s: 1.3 },
    ],
    lampadaires: [
      { x: 282, y: 1240, s: 1.3 }, { x: 718, y: 1240, s: 1.3 }, { x: 560, y: 1980, s: 1.3 },
    ],
    barques: [
      { x: 160, y: 2700, s: 1.4 },
      { x: 900, y: 2640, s: 1.3, sens: -1 },
      { x: 300, y: 2840, s: 1.2 },
      { x: 520, y: 2610, s: 1 },
    ],
    mouettes: [
      { x: 520, y: 2660, s: 1.3 },
      { x: 570, y: 2630, s: 1.0 },
      { x: 120, y: 2860, s: 1.1 },
      { x: 300, y: 70, s: 0.9 },
      { x: 340, y: 56, s: 0.7 },
    ],
    nuages: [
      { x: 160, y: 56, s: 1.2 },
      { x: 620, y: 44, s: 0.9 },
      { x: 900, y: 66, s: 0.8 },
    ],
    rochers: [
      { x: 560, y: 2860, s: 1.4 },
      { x: 905, y: 2850, s: 1.2 },
    ],
  },
};
