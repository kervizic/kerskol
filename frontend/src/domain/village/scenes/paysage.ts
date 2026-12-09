// Scene du village, format PAYSAGE (iPad couche, ordinateur) : toute la scene
// visible d'un coup. Au fond : la foret sur les collines, le moulin et son
// verger a gauche, le chateau a droite. Au centre : le bourg, sa place ronde
// et sa fontaine, la mairie au nord. La riviere descend a gauche (lavoir, deux
// ponts de pierre) jusqu'a la plage. En bas a droite : le port et son quai,
// le phare sur son rocher relie par une digue. Des maisons de village, des
// potagers, des murets, des moutons et des champs remplissent les vides.
// Coordonnees : viewBox 1600 x 1000 (voir domain/village/scene.ts).

import type { SceneVillage } from "../scene";

export const SCENE_PAYSAGE: SceneVillage = {
  format: "paysage",
  largeur: 1600,
  hauteur: 1000,
  largeurMinPx: 1000,
  batiments: [
    { id: "ecole", x: 612, y: 590, taille: 285, pancarte: { dx: 0, dy: 10 }, sol: "terre" },
    { id: "epicerie", x: 655, y: 872, taille: 280, pancarte: { dx: 0, dy: 10 }, sol: "pave" },
    { id: "phare", x: 1450, y: 796, taille: 280, pancarte: { dx: 0, dy: 14 }, sol: "rocher" },
    { id: "mairie", x: 822, y: 412, taille: 300, pancarte: { dx: 0, dy: 10 }, sol: "pave" },
    { id: "bibliotheque", x: 1258, y: 642, taille: 280, pancarte: { dx: -34, dy: -40 }, sol: "pave" },
    { id: "kiosque", x: 288, y: 802, taille: 262, pancarte: { dx: 0, dy: 10 }, sol: "herbe" },
    { id: "horloge", x: 1068, y: 522, taille: 252, pancarte: { dx: -14, dy: 10 }, sol: "pave" },
    { id: "poste", x: 945, y: 852, taille: 250, pancarte: { dx: 0, dy: 10 }, sol: "pave" },
    { id: "moulin", x: 252, y: 352, taille: 290, pancarte: { dx: 0, dy: 10 }, sol: "herbe" },
    { id: "chateau", x: 1332, y: 332, taille: 340, pancarte: { dx: 0, dy: 10 }, sol: "terre" },
    { id: "port", x: 1178, y: 868, taille: 270, pancarte: { dx: -20, dy: 8 }, sol: "quai" },
  ],
  mascotte: { x: 910, y: 662, taille: 104 },
  decor: {
    trait: 3,
    largeurRoute: 30,
    ciel: 92,
    soleil: { x: 1180, y: 40 },
    lointains: [
      "M 0 96 C 110 62 210 58 320 84 C 420 50 540 46 650 80 C 760 56 880 52 990 82 C 1100 48 1230 46 1340 78 C 1440 56 1530 58 1600 72 L 1600 140 L 0 140 Z",
    ],
    collines: [
      // crete du fond (la foret y pousse)
      { d: "M 0 150 C 160 108 330 104 480 130 C 640 98 820 96 980 124 C 1150 96 1330 98 1480 118 C 1540 112 1580 114 1600 118 L 1600 300 L 0 300 Z", teinte: "#A7D08A" },
      // colline du moulin
      { d: "M 0 470 L 0 236 C 90 204 190 190 280 196 C 370 204 436 256 470 330 C 484 386 470 440 436 470 C 300 492 120 492 0 470 Z", teinte: "#C2E29A" },
      // butte du chateau
      { d: "M 1080 430 C 1120 270 1220 196 1330 190 C 1450 186 1550 250 1600 320 L 1600 470 C 1450 450 1250 456 1080 430 Z", teinte: "#C6E49E" },
    ],
    mer: "M 0 940 C 200 934 420 944 560 956 C 700 966 860 966 980 946 C 1090 928 1180 884 1250 838 C 1310 798 1360 740 1430 700 C 1500 662 1560 648 1600 644 L 1600 1000 L 0 1000 Z",
    plage: "M 0 912 C 200 906 420 916 560 928 C 700 938 860 938 980 918 C 1090 900 1180 856 1250 810 C 1310 770 1360 712 1430 672 C 1500 634 1560 620 1600 616 L 1600 1000 L 0 1000 Z",
    ilots: [{ cx: 1450, cy: 810, rx: 112, ry: 44 }],
    riviere: {
      points: [
        [480, -10],
        [462, 120],
        [478, 240],
        [458, 400],
        [445, 520],
        [455, 640],
        [468, 745],
        [492, 850],
        [520, 1010],
      ],
      largeur: 36,
    },
    ponts: [
      { x: 458, y: 402, angle: -4, longueur: 84, largeur: 40, pierre: true },
      { x: 469, y: 746, angle: 14, longueur: 84, largeur: 40, pierre: true },
    ],
    routes: [
      // place -> mairie
      [
        [828, 586],
        [824, 500],
        [822, 414],
      ],
      // place -> horloge
      [
        [962, 616],
        [1012, 566],
        [1066, 526],
      ],
      // place -> bibliotheque
      [
        [976, 652],
        [1100, 664],
        [1256, 644],
      ],
      // mairie -> chateau (route du nord)
      [
        [822, 414],
        [900, 396],
        [1000, 364],
        [1110, 352],
        [1230, 338],
        [1330, 334],
      ],
      // rue commercante : place -> quai
      [
        [818, 712],
        [806, 800],
        [812, 870],
        [834, 922],
      ],
      // quai -> port
      [
        [834, 922],
        [960, 930],
        [1070, 912],
        [1176, 870],
      ],
      // epicerie
      [
        [808, 822],
        [730, 860],
        [657, 874],
      ],
      // poste
      [
        [810, 838],
        [880, 850],
        [943, 854],
      ],
      // ouest : place -> pont -> kiosque
      [
        [686, 664],
        [600, 704],
        [520, 738],
        [469, 746],
        [390, 782],
        [290, 804],
      ],
      // ecole
      [
        [690, 652],
        [646, 614],
        [614, 592],
      ],
      // mairie -> pont -> moulin
      [
        [822, 414],
        [720, 422],
        [620, 418],
        [520, 406],
        [458, 402],
        [360, 386],
        [254, 354],
      ],
    ],
    digue: [
      [1176, 870],
      [1272, 846],
      [1340, 826],
      [1400, 808],
      [1448, 800],
    ],
    ponton: { x: 1060, y: 948, longueur: 74, angle: 76 },
    place: { cx: 830, cy: 642, rx: 150, ry: 72 },
    parc: { cx: 288, cy: 800, rx: 170, ry: 78 },
    quai: [
      [990, 944],
      [1090, 926],
      [1180, 882],
      [1250, 836],
      [1300, 806],
      [1318, 826],
      [1264, 864],
      [1192, 908],
      [1100, 950],
      [1000, 968],
    ],
    champs: [
      { points: [[0, 168], [96, 150], [108, 214], [0, 232]], teinte: "#F3DC8E" },
      { points: [[0, 238], [110, 220], [118, 276], [0, 294]], teinte: "#D3E99E" },
      { points: [[98, 150], [196, 134], [204, 196], [108, 214]], teinte: "#EBC98A" },
      { points: [[1500, 214], [1600, 206], [1600, 262], [1506, 270]], teinte: "#F3DC8E" },
      { points: [[1506, 274], [1600, 266], [1600, 322], [1512, 330]], teinte: "#D3E99E" },
    ],
    forets: [
      { x0: 190, x1: 560, y: 150, s: 0.62, rangs: 2 },
      { x0: 690, x1: 980, y: 140, s: 0.58, rangs: 2 },
      { x0: 1100, x1: 1480, y: 144, s: 0.6, rangs: 2 },
    ],
    maisons: [
      { x: 560, y: 300, s: 0.82, toit: "chaume", mur: "creme", fumee: true },
      { x: 672, y: 278, s: 0.62, toit: "ardoise", mur: "pierre", sens: -1 },
      { x: 968, y: 318, s: 0.78, toit: "ardoise", mur: "blanc", longue: true, fumee: true },
      { x: 1092, y: 300, s: 0.62, toit: "tuile", mur: "creme", sens: -1 },
      { x: 84, y: 646, s: 0.9, toit: "ardoise", mur: "blanc", fumee: true },
      { x: 92, y: 782, s: 0.84, toit: "chaume", mur: "pierre", sens: -1 },
      { x: 400, y: 902, s: 0.82, toit: "ardoise", mur: "blanc", sens: -1 },
      { x: 1058, y: 738, s: 0.66, toit: "ardoise", mur: "creme", sens: -1 },
      { x: 1566, y: 560, s: 0.74, toit: "tuile", mur: "creme", sens: -1, fumee: true },
    ],
    jardins: [
      { x: 140, y: 686, w: 96, h: 44 },
      { x: 600, y: 316, w: 86, h: 34 },
    ],
    murets: [
      [
        [1420, 372],
        [1480, 388],
        [1600, 384],
      ],
      [
        [1420, 372],
        [1430, 488],
        [1600, 496],
      ],
      [
        [906, 336],
        [1040, 314],
      ],
    ],
    lavoir: { x: 398, y: 528, s: 1 },
    vergers: [{ x: 64, y: 436, cols: 4, rows: 2, pas: 54 }],
    moutons: [
      { x: 1468, y: 432, s: 1 },
      { x: 1528, y: 460, s: 0.95, sens: -1 },
      { x: 1566, y: 414, s: 0.85 },
      { x: 1500, y: 476, s: 0.9 },
    ],
    linges: [{ a: [30, 712], b: [128, 718] }],
    drapeaux: [
      { x: 1112, y: 934, s: 1, c: "#F28B6C" },
      { x: 1296, y: 822, s: 0.9, c: "#7FD3F7" },
      { x: 400, y: 708, s: 0.8, c: "#FF8FB3" },
    ],
    arbres: [
      { x: 140, y: 140, s: 0.7 }, { x: 40, y: 330, s: 0.8, v: 1 }, { x: 420, y: 230, s: 0.8, v: 2 },
      { x: 520, y: 220, s: 0.75 }, { x: 720, y: 196, s: 0.6, v: 2 }, { x: 1040, y: 236, s: 0.7, v: 1 },
      { x: 1570, y: 340, s: 0.8, v: 2 }, { x: 1440, y: 590, s: 0.85, v: 1 }, { x: 30, y: 560, s: 0.9 },
      { x: 30, y: 880, s: 0.9, v: 1 }, { x: 180, y: 900, s: 0.8, v: 2 }, { x: 540, y: 930, s: 0.8 },
      { x: 1080, y: 760, s: 0.8, v: 1 }, { x: 368, y: 640, s: 0.78, v: 2 }, { x: 1190, y: 452, s: 0.7 },
      { x: 720, y: 700, s: 0.7, v: 1 }, { x: 960, y: 470, s: 0.66, v: 1 },
    ],
    haies: [
      [
        [220, 520],
        [330, 506],
      ],
      [
        [1010, 760],
        [1080, 780],
      ],
    ],
    fleurs: [
      { x: 700, y: 600, c: "#F48FB1" }, { x: 958, y: 596, c: "#FFD54F" }, { x: 720, y: 690, c: "#90CAF9" },
      { x: 950, y: 700, c: "#F48FB1" }, { x: 200, y: 860, c: "#FFD54F" }, { x: 390, y: 850, c: "#F48FB1" },
      { x: 1370, y: 700, c: "#FFD54F" }, { x: 1150, y: 700, c: "#F48FB1" }, { x: 330, y: 470, c: "#90CAF9" },
      { x: 520, y: 640, c: "#FFD54F" },
    ],
    barrieres: [
      [
        [130, 734],
        [240, 734],
      ],
      [
        [120, 540],
        [200, 528],
      ],
    ],
    bancs: [
      { x: 742, y: 596, s: 1 },
      { x: 918, y: 596, s: 1 },
    ],
    lampadaires: [
      { x: 686, y: 610, s: 1 }, { x: 976, y: 610, s: 1 }, { x: 776, y: 730, s: 1 }, { x: 1004, y: 922, s: 1 },
    ],
    barques: [
      { x: 600, y: 986, s: 0.9 },
      { x: 900, y: 988, s: 1, sens: -1 },
      { x: 1290, y: 930, s: 1.1, sens: -1 },
      { x: 1560, y: 900, s: 1 },
      { x: 1580, y: 720, s: 0.8, sens: -1 },
    ],
    mouettes: [
      { x: 1330, y: 720, s: 0.9 },
      { x: 1370, y: 700, s: 0.75 },
      { x: 420, y: 60, s: 0.8 },
      { x: 452, y: 48, s: 0.65 },
      { x: 860, y: 70, s: 0.7 },
    ],
    nuages: [
      { x: 170, y: 48, s: 1 },
      { x: 640, y: 36, s: 0.8 },
      { x: 960, y: 58, s: 1.1 },
      { x: 1450, y: 42, s: 0.9 },
    ],
    rochers: [
      { x: 1392, y: 830, s: 1.1 },
      { x: 1586, y: 812, s: 0.9 },
      { x: 30, y: 950, s: 0.8 },
    ],
  },
};
