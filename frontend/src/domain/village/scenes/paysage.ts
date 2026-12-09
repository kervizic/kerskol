// Scene du village, format PAYSAGE (iPad couche, ordinateur) : toute la scene
// visible d'un coup. Le fond (collines, chateau, moulin) est en haut, la mer
// en bas a droite (port, phare sur son ilot relie par une digue), la riviere
// descend a gauche vers la mer, le bourg et sa place au centre.
// Coordonnees : viewBox 1600 x 1000 (voir domain/village/scene.ts).

import type { SceneVillage } from "../scene";

export const SCENE_PAYSAGE: SceneVillage = {
  format: "paysage",
  largeur: 1600,
  hauteur: 1000,
  largeurMinPx: 1000,
  batiments: [
    { id: "ecole", x: 560, y: 585, taille: 240, pancarte: { dx: -30, dy: 22 } },
    { id: "epicerie", x: 650, y: 870, taille: 230, pancarte: { dx: -20, dy: 22 } },
    { id: "phare", x: 1455, y: 800, taille: 260, pancarte: { dx: 20, dy: 24 } },
    { id: "mairie", x: 800, y: 350, taille: 250, pancarte: { dx: 0, dy: 22 } },
    { id: "bibliotheque", x: 1200, y: 590, taille: 230, pancarte: { dx: 30, dy: 22 } },
    { id: "kiosque", x: 300, y: 800, taille: 220, pancarte: { dx: 0, dy: 24 } },
    { id: "horloge", x: 1020, y: 540, taille: 220, pancarte: { dx: -30, dy: 22 } },
    { id: "poste", x: 930, y: 850, taille: 210, pancarte: { dx: 10, dy: 22 } },
    { id: "moulin", x: 270, y: 350, taille: 250, pancarte: { dx: 10, dy: 22 } },
    { id: "chateau", x: 1300, y: 300, taille: 300, pancarte: { dx: 0, dy: 22 } },
    { id: "port", x: 1200, y: 870, taille: 230, pancarte: { dx: 0, dy: 22 } },
  ],
  mascotte: { x: 880, y: 612, taille: 110 },
  decor: {
    trait: 3,
    largeurRoute: 30,
    ciel: 70,
    lointains: [
      "M 0 70 C 120 30 220 40 330 62 C 430 30 560 34 660 66 C 760 44 860 40 960 68 C 1080 36 1200 40 1320 66 C 1420 40 1520 44 1600 60 L 1600 90 L 0 90 Z",
    ],
    collines: [
      // butte du chateau
      { d: "M 1060 420 C 1110 250 1210 170 1310 165 C 1430 160 1540 250 1600 330 L 1600 460 C 1450 440 1240 450 1060 420 Z", teinte: "#B6DC8C" },
      // colline du moulin
      { d: "M 0 470 L 0 240 C 80 210 180 190 270 195 C 360 200 430 260 470 330 C 480 380 470 440 430 470 C 300 490 120 490 0 470 Z", teinte: "#B6DC8C" },
    ],
    mer: "M 0 970 C 220 974 450 984 620 990 C 800 992 960 968 1060 935 C 1140 908 1190 885 1250 858 C 1320 826 1360 770 1420 728 C 1480 690 1550 672 1600 668 L 1600 1000 L 0 1000 Z",
    plage: "M 0 952 C 220 956 450 966 620 972 C 790 974 935 948 1042 914 C 1122 888 1172 864 1232 838 C 1302 806 1342 750 1402 708 C 1462 670 1542 652 1600 648 L 1600 1000 L 0 1000 Z",
    ilots: [{ cx: 1458, cy: 820, rx: 118, ry: 44 }],
    riviere: {
      points: [
        [455, -10],
        [440, 120],
        [458, 250],
        [440, 380],
        [425, 520],
        [448, 640],
        [452, 720],
        [478, 860],
        [520, 1010],
      ],
      largeur: 34,
    },
    ponts: [
      { x: 441, y: 377, angle: 0, longueur: 74, largeur: 36 },
      { x: 452, y: 722, angle: -22, longueur: 76, largeur: 36 },
    ],
    routes: [
      // place -> mairie
      [
        [800, 530],
        [800, 440],
        [800, 356],
      ],
      // place -> horloge
      [
        [925, 575],
        [975, 556],
        [1020, 542],
      ],
      // place -> bibliotheque
      [
        [935, 612],
        [1050, 625],
        [1200, 594],
      ],
      // mairie -> chateau (par le nord)
      [
        [800, 356],
        [900, 360],
        [990, 340],
        [1100, 352],
        [1210, 318],
        [1300, 302],
      ],
      // rue commercante : place -> quai
      [
        [800, 660],
        [790, 760],
        [800, 850],
        [830, 935],
      ],
      // quai -> port
      [
        [830, 935],
        [960, 940],
        [1080, 910],
        [1200, 872],
      ],
      // epicerie
      [
        [793, 800],
        [720, 858],
        [652, 872],
      ],
      // poste
      [
        [797, 822],
        [870, 845],
        [930, 852],
      ],
      // ouest : place -> pont -> kiosque
      [
        [665, 615],
        [620, 662],
        [540, 700],
        [452, 722],
        [370, 770],
        [300, 802],
      ],
      // ecole
      [
        [598, 672],
        [560, 587],
      ],
      // mairie -> pont -> moulin
      [
        [800, 356],
        [700, 372],
        [600, 378],
        [520, 380],
        [441, 377],
        [360, 368],
        [272, 352],
      ],
    ],
    digue: [
      [1200, 872],
      [1330, 862],
      [1410, 832],
      [1455, 812],
    ],
    ponton: { x: 1262, y: 868, longueur: 90, angle: 55 },
    place: { cx: 800, cy: 592, rx: 145, ry: 72 },
    cour: [
      [470, 600],
      [640, 600],
      [652, 640],
      [458, 640],
    ],
    parc: { cx: 300, cy: 800, rx: 175, ry: 90 },
    champs: [
      { points: [[20, 380], [140, 360], [150, 430], [26, 450]], teinte: "#F3DC8E" },
      { points: [[26, 458], [152, 438], [160, 500], [30, 520]], teinte: "#C9E59A" },
      { points: [[150, 430], [250, 412], [262, 470], [160, 492]], teinte: "#F0C987" },
    ],
    arbres: [
      { x: 600, y: 220, s: 1.1 }, { x: 660, y: 270, s: 0.9, v: 1 }, { x: 560, y: 300, s: 0.85, v: 2 },
      { x: 960, y: 200, s: 0.9, v: 1 }, { x: 1040, y: 250, s: 1 }, { x: 1520, y: 430, s: 1.1, v: 2 },
      { x: 1570, y: 520, s: 0.9 }, { x: 1440, y: 560, s: 1, v: 1 }, { x: 60, y: 600, s: 1.1, v: 1 },
      { x: 110, y: 690, s: 0.9 }, { x: 50, y: 800, s: 1, v: 2 }, { x: 120, y: 900, s: 0.85 },
      { x: 520, y: 880, s: 0.9, v: 1 }, { x: 560, y: 940, s: 0.75 }, { x: 1080, y: 760, s: 0.9, v: 2 },
      { x: 360, y: 560, s: 0.8, v: 1 }, { x: 680, y: 160, s: 0.7, v: 2 }, { x: 140, y: 140, s: 0.8 },
      { x: 30, y: 230, s: 0.9, v: 1 }, { x: 1580, y: 240, s: 0.8, v: 1 },
    ],
    haies: [
      [
        [34, 540],
        [110, 528],
        [186, 512],
      ],
    ],
    fleurs: [
      { x: 690, y: 560, c: "#F48FB1" }, { x: 910, y: 560, c: "#FFD54F" }, { x: 700, y: 640, c: "#90CAF9" },
      { x: 905, y: 640, c: "#F48FB1" }, { x: 230, y: 870, c: "#FFD54F" }, { x: 380, y: 860, c: "#F48FB1" },
      { x: 1350, y: 620, c: "#FFD54F" }, { x: 1110, y: 690, c: "#F48FB1" }, { x: 480, y: 470, c: "#90CAF9" },
    ],
    barrieres: [
      [
        [470, 600],
        [640, 600],
      ],
      [
        [180, 500],
        [260, 485],
        [330, 470],
      ],
    ],
    bancs: [
      { x: 720, y: 548, s: 1 },
      { x: 875, y: 548, s: 1 },
    ],
    lampadaires: [
      { x: 668, y: 560, s: 1 }, { x: 935, y: 560, s: 1 }, { x: 760, y: 690, s: 1 }, { x: 1010, y: 920, s: 1 },
    ],
    barques: [
      { x: 1050, y: 975, s: 1 },
      { x: 1360, y: 930, s: 1.1, sens: -1 },
      { x: 1560, y: 930, s: 0.9 },
    ],
    mouettes: [
      { x: 1400, y: 640, s: 1 },
      { x: 1440, y: 610, s: 0.8 },
      { x: 1180, y: 980, s: 0.8 },
    ],
    nuages: [
      { x: 180, y: 46, s: 1 },
      { x: 720, y: 36, s: 0.8 },
      { x: 1120, y: 54, s: 1.1 },
    ],
    rochers: [
      { x: 1395, y: 820, s: 1 },
      { x: 1585, y: 815, s: 0.8 },
    ],
  },
};
