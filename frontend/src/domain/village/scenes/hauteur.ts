// Scene du village, format EN HAUTEUR (iPad debout, telephone) : le meme
// village compose en hauteur, qu'on fait defiler verticalement. Le chateau et
// le moulin en haut, le bourg et sa place au milieu, la mer en bas (port,
// phare). La riviere descend le long du bord droit jusqu'a la mer.
// Coordonnees : viewBox 1000 x 3100 (voir domain/village/scene.ts).

import type { SceneVillage } from "../scene";

export const SCENE_HAUTEUR: SceneVillage = {
  format: "hauteur",
  largeur: 1000,
  hauteur: 3100,
  largeurMinPx: 360,
  batiments: [
    { id: "ecole", x: 230, y: 1510, taille: 340, pancarte: { dx: 0, dy: 24 } },
    { id: "epicerie", x: 260, y: 1930, taille: 330, pancarte: { dx: 0, dy: 24 } },
    { id: "phare", x: 720, y: 2870, taille: 360, pancarte: { dx: 0, dy: 24 } },
    { id: "mairie", x: 620, y: 990, taille: 360, pancarte: { dx: 0, dy: 24 } },
    { id: "bibliotheque", x: 770, y: 1490, taille: 320, pancarte: { dx: -40, dy: 24 } },
    { id: "kiosque", x: 770, y: 2320, taille: 300, pancarte: { dx: 0, dy: 24 } },
    { id: "horloge", x: 210, y: 1020, taille: 320, pancarte: { dx: 0, dy: 24 } },
    { id: "poste", x: 760, y: 1905, taille: 300, pancarte: { dx: 0, dy: 24 } },
    { id: "moulin", x: 250, y: 560, taille: 340, pancarte: { dx: 0, dy: 24 } },
    { id: "chateau", x: 700, y: 470, taille: 400, pancarte: { dx: 0, dy: 24 } },
    { id: "port", x: 320, y: 2420, taille: 330, pancarte: { dx: 0, dy: 24 } },
  ],
  mascotte: { x: 610, y: 1345, taille: 150 },
  decor: {
    trait: 5,
    largeurRoute: 46,
    ciel: 90,
    lointains: [
      "M 0 92 C 90 50 200 56 300 84 C 400 52 520 50 620 86 C 720 58 840 54 1000 80 L 1000 120 L 0 120 Z",
    ],
    collines: [
      { d: "M 470 640 C 500 380 600 190 730 180 C 860 172 960 260 1000 300 L 1000 660 C 820 690 620 680 470 640 Z", teinte: "#B6DC8C" },
      { d: "M 0 700 L 0 300 C 100 250 200 240 280 260 C 380 290 450 400 470 520 C 480 600 450 680 400 710 C 260 740 100 730 0 700 Z", teinte: "#B6DC8C" },
    ],
    mer: "M 0 2500 C 150 2510 300 2520 450 2540 C 600 2560 760 2580 860 2570 C 920 2564 970 2550 1000 2540 L 1000 3100 L 0 3100 Z",
    plage: "M 0 2472 C 150 2482 300 2492 450 2512 C 600 2532 760 2552 860 2542 C 920 2536 970 2522 1000 2512 L 1000 2548 C 970 2558 920 2572 860 2578 C 760 2588 600 2568 450 2548 C 300 2528 150 2518 0 2508 Z",
    ilots: [{ cx: 720, cy: 2890, rx: 190, ry: 70 }],
    riviere: {
      points: [
        [462, 100],
        [470, 340],
        [505, 560],
        [620, 650],
        [790, 660],
        [920, 710],
        [960, 900],
        [948, 1200],
        [965, 1500],
        [952, 1900],
        [962, 2250],
        [950, 2560],
      ],
      largeur: 54,
    },
    ponts: [{ x: 842, y: 672, angle: 64, longueur: 110, largeur: 56 }],
    routes: [
      // place -> mairie
      [
        [560, 1222],
        [600, 1110],
        [620, 1000],
      ],
      // place -> horloge
      [
        [320, 1262],
        [260, 1150],
        [212, 1030],
      ],
      // place -> ecole
      [
        [300, 1345],
        [252, 1430],
        [232, 1512],
      ],
      // place -> bibliotheque
      [
        [690, 1345],
        [750, 1420],
        [770, 1492],
      ],
      // place -> chateau (par le pont)
      [
        [660, 1240],
        [860, 1150],
        [905, 960],
        [890, 780],
        [842, 672],
        [790, 590],
        [705, 478],
      ],
      // horloge -> moulin
      [
        [212, 1030],
        [90, 940],
        [70, 820],
        [110, 700],
        [180, 610],
        [250, 566],
      ],
      // rue commercante : place -> port
      [
        [500, 1400],
        [510, 1600],
        [505, 1800],
        [510, 2000],
        [500, 2200],
        [440, 2380],
        [322, 2422],
      ],
      // epicerie
      [
        [507, 1850],
        [380, 1890],
        [262, 1932],
      ],
      // poste
      [
        [506, 1790],
        [640, 1830],
        [760, 1906],
      ],
      // kiosque
      [
        [505, 2150],
        [640, 2240],
        [770, 2322],
      ],
    ],
    digue: [
      [322, 2424],
      [420, 2580],
      [540, 2730],
      [650, 2860],
      [718, 2872],
    ],
    ponton: { x: 180, y: 2500, longueur: 140, angle: 80 },
    place: { cx: 500, cy: 1300, rx: 220, ry: 100 },
    cour: [
      [372, 1446],
      [462, 1446],
      [466, 1560],
      [372, 1560],
    ],
    parc: { cx: 770, cy: 2320, rx: 215, ry: 115 },
    champs: [
      { points: [[20, 130], [150, 118], [160, 200], [24, 216]], teinte: "#F3DC8E" },
      { points: [[160, 118], [300, 112], [312, 190], [168, 200]], teinte: "#C9E59A" },
      { points: [[24, 222], [162, 206], [170, 280], [28, 300]], teinte: "#F0C987" },
    ],
    arbres: [
      { x: 60, y: 1700, s: 1.3, v: 1 }, { x: 420, y: 2030, s: 1.1 }, { x: 70, y: 2150, s: 1.3, v: 2 },
      { x: 930, y: 2080, s: 1.0 }, { x: 420, y: 760, s: 1.2, v: 2 }, { x: 900, y: 1120, s: 1.1, v: 1 },
      { x: 60, y: 1300, s: 1.2 }, { x: 410, y: 160, s: 1.1, v: 1 }, { x: 940, y: 240, s: 1.0, v: 2 },
      { x: 600, y: 2040, s: 1.0, v: 1 }, { x: 130, y: 2000, s: 0.9 },
    ],
    haies: [
      [
        [376, 1590],
        [466, 1590],
      ],
      [
        [30, 330],
        [100, 322],
      ],
    ],
    fleurs: [
      { x: 330, y: 1230, c: "#F48FB1" }, { x: 680, y: 1230, c: "#FFD54F" }, { x: 340, y: 1380, c: "#90CAF9" },
      { x: 670, y: 1385, c: "#F48FB1" }, { x: 600, y: 2340, c: "#FFD54F" }, { x: 900, y: 2330, c: "#F48FB1" },
      { x: 420, y: 1700, c: "#90CAF9" }, { x: 580, y: 1700, c: "#FFD54F" },
    ],
    barrieres: [
      [
        [372, 1446],
        [462, 1446],
      ],
      [
        [30, 310],
        [170, 290],
        [300, 280],
      ],
    ],
    bancs: [
      { x: 400, y: 1240, s: 1.4 },
      { x: 600, y: 1240, s: 1.4 },
    ],
    lampadaires: [
      { x: 285, y: 1300, s: 1.4 }, { x: 715, y: 1300, s: 1.4 }, { x: 460, y: 1700, s: 1.4 }, { x: 550, y: 2100, s: 1.4 },
    ],
    barques: [
      { x: 160, y: 2720, s: 1.5 },
      { x: 900, y: 2700, s: 1.4, sens: -1 },
      { x: 300, y: 2980, s: 1.3 },
    ],
    mouettes: [
      { x: 520, y: 2660, s: 1.4 },
      { x: 570, y: 2630, s: 1.1 },
      { x: 120, y: 2870, s: 1.2 },
    ],
    nuages: [
      { x: 160, y: 56, s: 1.3 },
      { x: 760, y: 48, s: 1.1 },
    ],
    rochers: [
      { x: 560, y: 2920, s: 1.5 },
      { x: 905, y: 2900, s: 1.3 },
    ],
  },
};
