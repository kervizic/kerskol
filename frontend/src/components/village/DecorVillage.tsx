// Le DECOR de la scene du village, dessine en SVG a partir des donnees du
// format (domain/village/scenes/<format>.ts) : ciel et lumiere douce,
// lointains, foret, collines, champs, mer (vagues, ecume), plage, riviere et
// ponts de pierre, lavoir, routes, place pavee et fontaine, quai, digue,
// maisons de village (fumee), potagers, murets, verger, moutons, linge,
// arbres, haies, fleurs, barques, oiseaux, nuages. Et, sous chaque batiment,
// son SOL (pave, terre, herbe) et une ombre douce : les batiments sont poses
// dans le village, pas colles dessus.
//
// Meme style que les dessins des batiments : contours noirs nets et
// reguliers, aplats pastel, formes rondes. Aucun texte, aucun personnage.
// Purement decoratif (aria-hidden).
//
// Animations legeres en CSS (mer, fumee, nuages, drapeaux, linge, barques),
// sur des transformations seulement ; coupees si l'appareil demande de
// reduire les animations.
//
// Refaire le decor pour un autre theme : garder les memes donnees et changer
// les couleurs / primitives ci-dessous (ou fournir un autre composant).

import { memo, useId, type ReactNode } from "react";
import { cheminLisse, type EmplacementBatiment, type MaisonDecor, type Pt, type SceneVillage } from "../../domain/village/scene";

const ENCRE = "#2b2b2b";
const C = {
  cielHaut: "#BFE4F6",
  cielBas: "#F3F8E8",
  soleil: "#FFF1B8",
  lointain: "#B9D9D2",
  lointainFonce: "#A3CCC4",
  herbe: "#CDEAA2",
  herbeTaches: ["#D7EFAE", "#C3E496", "#D3EBA0", "#C8E7A4"],
  touffe: "#9CCB6E",
  herbeParc: "#BFE496",
  mer: "#8FD3EE",
  merProfond: "#6EC0E4",
  merClair: "#C4EAF8",
  ecume: "#FFFFFF",
  plage: "#F6E2B0",
  sable: "#F5E7BF",
  bordRoute: "#C6A469",
  place: "#EFE0C0",
  pave: "#E2CFA6",
  terre: "#EAD5A6",
  pierre: "#D8D2C6",
  pierreFonce: "#B9B1A3",
  pierreClaire: "#E7E2D8",
  bois: "#C99A62",
  boisFonce: "#9A6B3E",
  feuillage: ["#6DB85A", "#5FA84B", "#86C766"],
  foret: ["#4F9A4C", "#5CA957", "#468C48"],
  fruit: "#E8574B",
  haie: "#5FA84B",
  blanc: "#FFFFFF",
} as const;

// Murs et toits des maisons de decor (face eclairee / cote a l'ombre).
const MURS = {
  pierre: ["#E1DACD", "#C9C1B2"],
  blanc: ["#FBF7EE", "#E6DECF"],
  creme: ["#F8E8C6", "#E6D0A6"],
} as const;
const TOITS = {
  ardoise: ["#7C93B4", "#627A9C"],
  chaume: ["#F0CF78", "#D8B357"],
  tuile: ["#E8946A", "#CC7752"],
} as const;
const VOLETS = ["#7FB5E0", "#8CC47A", "#E58C8C", "#F2C35B"];

// Petit generateur pseudo-aleatoire deterministe (decor identique a chaque rendu).
function hasard(graine: number): () => number {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const poly = (pts: readonly Pt[]) => pts.map(([x, y], i) => `${i ? "L" : "M"} ${x} ${y}`).join(" ") + " Z";

// --------------------------------------------------------------------------
// Petites primitives (k = echelle des objets : 1 en paysage).

function Arbre({ x, y, s, v = 0, k, fruits }: { x: number; y: number; s: number; v?: number; k: number; fruits?: boolean }) {
  const r = 24 * s * k;
  const t = 3 * k;
  const vert = fruits ? "#7CC25E" : C.feuillage[v % C.feuillage.length];
  return (
    <g>
      <ellipse cx={x + r * 0.15} cy={y + 2 * k} rx={r * 0.9} ry={r * 0.3} fill="rgba(50,80,30,0.2)" />
      <rect x={x - 4.5 * s * k} y={y - r * 0.7} width={9 * s * k} height={r * 0.72} rx={3 * k} fill={C.boisFonce} stroke={ENCRE} strokeWidth={t} />
      {v === 2 && !fruits ? (
        <path
          d={`M ${x} ${y - r * 2.4} C ${x + r * 0.5} ${y - r * 1.7} ${x + r} ${y - r * 1.1} ${x + r * 0.95} ${y - r * 0.75} C ${x + r * 0.5} ${y - r * 0.55} ${x - r * 0.5} ${y - r * 0.55} ${x - r * 0.95} ${y - r * 0.75} C ${x - r} ${y - r * 1.1} ${x - r * 0.5} ${y - r * 1.7} ${x} ${y - r * 2.4} Z`}
          fill="#4E9A45"
          stroke={ENCRE}
          strokeWidth={t}
          strokeLinejoin="round"
        />
      ) : (
        <circle cx={x} cy={y - r * 1.35} r={r} fill={vert} stroke={ENCRE} strokeWidth={t} />
      )}
      <circle cx={x - r * 0.35} cy={y - r * (v === 2 && !fruits ? 1.5 : 1.65)} r={r * 0.22} fill={C.blanc} opacity={0.3} />
      {fruits &&
        [
          [-0.45, -1.2],
          [0.35, -1.55],
          [0.5, -1.05],
          [-0.1, -0.85],
          [0.05, -1.95],
        ].map(([dx, dy], i) => <circle key={i} cx={x + dx * r} cy={y + dy * r} r={3.6 * k * s} fill={C.fruit} stroke={ENCRE} strokeWidth={1.4 * k} />)}
    </g>
  );
}

// Arbre de foret (plus simple, sans ombre : rangs serres au fond).
function ArbreForet({ x, y, s, v, k }: { x: number; y: number; s: number; v: number; k: number }) {
  const r = 22 * s * k;
  const t = 2.6 * k;
  const vert = C.foret[v % C.foret.length];
  if (v % 2 === 0)
    return (
      <path
        d={`M ${x} ${y - r * 2.5} C ${x + r * 0.45} ${y - r * 1.8} ${x + r * 0.95} ${y - r * 0.9} ${x + r * 0.9} ${y - r * 0.4} C ${x + r * 0.4} ${y - r * 0.2} ${x - r * 0.4} ${y - r * 0.2} ${x - r * 0.9} ${y - r * 0.4} C ${x - r * 0.95} ${y - r * 0.9} ${x - r * 0.45} ${y - r * 1.8} ${x} ${y - r * 2.5} Z`}
        fill={vert}
        stroke={ENCRE}
        strokeWidth={t}
        strokeLinejoin="round"
      />
    );
  return <circle cx={x} cy={y - r * 1.05} r={r} fill={vert} stroke={ENCRE} strokeWidth={t} />;
}

function Fleurs({ x, y, c, k }: { x: number; y: number; c: string; k: number }) {
  const pts: Pt[] = [
    [-12, 0],
    [-4, -7],
    [5, 1],
    [13, -5],
    [2, 8],
  ];
  return (
    <g>
      <ellipse cx={x} cy={y + 3 * k} rx={20 * k} ry={9 * k} fill="#9ED07A" stroke={ENCRE} strokeWidth={2 * k} />
      {pts.map(([dx, dy], i) => (
        <circle key={i} cx={x + dx * k} cy={y + dy * k - 2 * k} r={4.5 * k} fill={i % 2 ? C.blanc : c} stroke={ENCRE} strokeWidth={1.6 * k} />
      ))}
    </g>
  );
}

function Banc({ x, y, s, k }: { x: number; y: number; s: number; k: number }) {
  const w = 34 * s * k;
  const t = 2.4 * k;
  return (
    <g>
      <rect x={x - w / 2} y={y - 18 * s * k} width={w} height={7 * s * k} rx={2 * k} fill={C.bois} stroke={ENCRE} strokeWidth={t} />
      <rect x={x - w / 2} y={y - 9 * s * k} width={w} height={6 * s * k} rx={2 * k} fill={C.bois} stroke={ENCRE} strokeWidth={t} />
      <path d={`M ${x - w / 2 + 4 * k} ${y - 3 * s * k} v ${5 * s * k} M ${x + w / 2 - 4 * k} ${y - 3 * s * k} v ${5 * s * k}`} stroke={ENCRE} strokeWidth={t * 1.2} strokeLinecap="round" />
    </g>
  );
}

function Lampadaire({ x, y, s, k }: { x: number; y: number; s: number; k: number }) {
  const h = 52 * s * k;
  const t = 2.4 * k;
  return (
    <g>
      <ellipse cx={x} cy={y} rx={7 * s * k} ry={3 * s * k} fill="rgba(60,90,30,0.2)" />
      <path d={`M ${x} ${y} V ${y - h}`} stroke={ENCRE} strokeWidth={5 * s * k} strokeLinecap="round" />
      <path d={`M ${x} ${y} V ${y - h}`} stroke="#5D6B7A" strokeWidth={2.4 * s * k} strokeLinecap="round" />
      <rect x={x - 6 * s * k} y={y - h - 13 * s * k} width={12 * s * k} height={13 * s * k} rx={3 * k} fill="#FFE38A" stroke={ENCRE} strokeWidth={t} />
      <path d={`M ${x - 8 * s * k} ${y - h - 13 * s * k} h ${16 * s * k} l ${-8 * s * k} ${-7 * s * k} z`} fill="#5D6B7A" stroke={ENCRE} strokeWidth={t} strokeLinejoin="round" />
    </g>
  );
}

function Rocher({ x, y, s, k }: { x: number; y: number; s: number; k: number }) {
  const r = 18 * s * k;
  return (
    <g>
      <path
        d={`M ${x - r} ${y} C ${x - r} ${y - r * 0.9} ${x - r * 0.3} ${y - r * 1.1} ${x + r * 0.2} ${y - r} C ${x + r * 0.8} ${y - r * 0.9} ${x + r * 1.1} ${y - r * 0.4} ${x + r} ${y} Z`}
        fill={C.pierre}
        stroke={ENCRE}
        strokeWidth={2.6 * k}
        strokeLinejoin="round"
      />
      <path d={`M ${x - r * 0.4} ${y - r * 0.6} q ${r * 0.2} ${-r * 0.2} ${r * 0.5} ${-r * 0.15}`} stroke={C.blanc} strokeWidth={2 * k} fill="none" strokeLinecap="round" opacity={0.7} />
    </g>
  );
}

function Barque({ x, y, s, sens = 1, k, i }: { x: number; y: number; s: number; sens?: 1 | -1; k: number; i: number }) {
  const w = 30 * s * k;
  const t = 2.6 * k;
  const coque = ["#F28B6C", "#7FB5E0", "#F2C35B", "#8CC47A"][i % 4];
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="kk-vs-anim kk-vs-barque" style={{ animationDelay: `${-i * 1.3}s` }}>
        <g transform={`scale(${sens} 1)`}>
          <path d={`M ${-w * 1.5} ${10 * s * k} q ${w * 1.5} ${8 * s * k} ${w * 3} 0`} stroke={C.blanc} strokeWidth={2.4 * k} fill="none" strokeLinecap="round" opacity={0.8} />
          <path
            d={`M ${-w} ${-6 * s * k} L ${w} ${-6 * s * k} C ${w * 0.8} ${6 * s * k} ${w * 0.5} ${9 * s * k} 0 ${9 * s * k} C ${-w * 0.5} ${9 * s * k} ${-w * 0.8} ${6 * s * k} ${-w} ${-6 * s * k} Z`}
            fill={coque}
            stroke={ENCRE}
            strokeWidth={t}
            strokeLinejoin="round"
          />
          <path d={`M ${-w * 0.9} ${-6 * s * k} L ${w * 0.9} ${-6 * s * k}`} stroke={C.blanc} strokeWidth={3 * k} />
          <path d={`M ${w * 0.1} ${-6 * s * k} V ${-40 * s * k}`} stroke={ENCRE} strokeWidth={t} strokeLinecap="round" />
          <path d={`M ${w * 0.18} ${-38 * s * k} L ${w * 0.95} ${-10 * s * k} L ${w * 0.18} ${-10 * s * k} Z`} fill={C.blanc} stroke={ENCRE} strokeWidth={t} strokeLinejoin="round" />
        </g>
      </g>
    </g>
  );
}

function Mouette({ x, y, s, k }: { x: number; y: number; s: number; k: number }) {
  const w = 12 * s * k;
  return (
    <path
      d={`M ${x - w} ${y} q ${w * 0.5} ${-w * 0.7} ${w} 0 q ${w * 0.5} ${-w * 0.7} ${w} 0`}
      stroke={ENCRE}
      strokeWidth={2.6 * k}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

function Nuage({ x, y, s, k }: { x: number; y: number; s: number; k: number }) {
  const r = 20 * s * k;
  return (
    <path
      d={`M ${x - r * 2.2} ${y + r * 0.6} C ${x - r * 3} ${y + r * 0.6} ${x - r * 2.8} ${y - r * 0.6} ${x - r * 1.8} ${y - r * 0.3} C ${x - r * 1.6} ${y - r * 1.3} ${x - r * 0.2} ${y - r * 1.4} ${x} ${y - r * 0.6} C ${x + r * 0.5} ${y - r * 1.5} ${x + r * 2} ${y - r * 1.2} ${x + r * 1.9} ${y - r * 0.1} C ${x + r * 2.9} ${y - r * 0.1} ${x + r * 2.9} ${y + r * 0.6} ${x + r * 2.1} ${y + r * 0.6} Z`}
      fill={C.blanc}
      stroke={ENCRE}
      strokeWidth={2.6 * k}
      strokeLinejoin="round"
    />
  );
}

// Pont : de pierre (arche sombre sur l'eau, parapets) ou de bois.
function Pont({ x, y, angle, longueur, largeur, pierre, k }: { x: number; y: number; angle: number; longueur: number; largeur: number; pierre?: boolean; k: number }) {
  const l = longueur / 2;
  const w = largeur / 2;
  const t = 3 * k;
  if (pierre) {
    const ar = l * 0.5;
    return (
      <g transform={`translate(${x} ${y}) rotate(${angle})`}>
        {/* face avant : l'arche au-dessus de l'eau */}
        <path d={`M ${-l} ${w - 2 * k} H ${l} V ${w + 16 * k} H ${-l} Z`} fill={C.pierreFonce} stroke={ENCRE} strokeWidth={t} strokeLinejoin="round" />
        <path d={`M ${-ar} ${w + 16 * k} A ${ar} ${ar * 0.6} 0 0 1 ${ar} ${w + 16 * k} Z`} fill="#4E7F95" stroke={ENCRE} strokeWidth={t} strokeLinejoin="round" />
        <rect x={-l} y={-w} width={longueur} height={largeur} rx={3 * k} fill="#D9CDB6" stroke={ENCRE} strokeWidth={t} />
        <path d={`M ${-l + 6 * k} 0 H ${l - 6 * k}`} stroke="#C8B99E" strokeWidth={largeur * 0.45} strokeDasharray={`${10 * k} ${5 * k}`} />
        {[-w, w].map((yy) => (
          <g key={yy}>
            <path d={`M ${-l - 4 * k} ${yy} H ${l + 4 * k}`} stroke={ENCRE} strokeWidth={12 * k} strokeLinecap="round" />
            <path d={`M ${-l - 4 * k} ${yy} H ${l + 4 * k}`} stroke="#B3A68F" strokeWidth={7.4 * k} strokeLinecap="round" />
            <path d={`M ${-l - 4 * k} ${yy - 1.5 * k} H ${l + 4 * k}`} stroke="#CFC3AC" strokeWidth={2.4 * k} strokeLinecap="round" strokeDasharray={`${9 * k} ${4 * k}`} />
          </g>
        ))}
      </g>
    );
  }
  const planches = Math.max(3, Math.round(longueur / (12 * k)));
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <rect x={-l} y={-w} width={longueur} height={largeur} rx={4 * k} fill={C.bois} stroke={ENCRE} strokeWidth={t} />
      {Array.from({ length: planches - 1 }, (_, i) => {
        const px = -l + ((i + 1) * longueur) / planches;
        return <path key={i} d={`M ${px} ${-w + 2 * k} V ${w - 2 * k}`} stroke={C.boisFonce} strokeWidth={1.6 * k} />;
      })}
      {[-w, w].map((yy) => (
        <g key={yy}>
          <path d={`M ${-l} ${yy} H ${l}`} stroke={ENCRE} strokeWidth={7 * k} strokeLinecap="round" />
          <path d={`M ${-l} ${yy} H ${l}`} stroke={C.boisFonce} strokeWidth={3.4 * k} strokeLinecap="round" />
        </g>
      ))}
    </g>
  );
}

function Ponton({ x, y, longueur, angle, k }: { x: number; y: number; longueur: number; angle: number; k: number }) {
  const w = 22 * k;
  const t = 2.6 * k;
  const n = Math.max(3, Math.round(longueur / (14 * k)));
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      {[0.25, 0.75].map((f) =>
        [-1, 1].map((c) => <rect key={`${f}${c}`} x={longueur * f - 3 * k} y={c * (w / 2) - 3 * k} width={6 * k} height={12 * k} rx={2 * k} fill={C.boisFonce} stroke={ENCRE} strokeWidth={t * 0.8} />),
      )}
      <rect x={0} y={-w / 2} width={longueur} height={w} rx={3 * k} fill={C.bois} stroke={ENCRE} strokeWidth={t} />
      {Array.from({ length: n - 1 }, (_, i) => (
        <path key={i} d={`M ${((i + 1) * longueur) / n} ${-w / 2 + 2 * k} V ${w / 2 - 2 * k}`} stroke={C.boisFonce} strokeWidth={1.4 * k} />
      ))}
    </g>
  );
}

function Barriere({ points, k }: { points: Pt[]; k: number }) {
  const t = 2.2 * k;
  const h = 14 * k;
  const poteaux: Pt[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / (26 * k)));
    for (let j = 0; j <= n; j++) if (i === 0 || j > 0) poteaux.push([ax + ((bx - ax) * j) / n, ay + ((by - ay) * j) / n]);
  }
  const rail = (dy: number) => points.map(([px, py], i) => `${i ? "L" : "M"} ${px} ${py - dy}`).join(" ");
  return (
    <g>
      {[h * 0.75, h * 0.35].map((dy) => (
        <g key={dy}>
          <path d={rail(dy)} stroke={ENCRE} strokeWidth={5.4 * k} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d={rail(dy)} stroke={C.bois} strokeWidth={2.4 * k} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
      {poteaux.map(([px, py], i) => (
        <rect key={i} x={px - 3 * k} y={py - h} width={6 * k} height={h + 2 * k} rx={2 * k} fill={C.bois} stroke={ENCRE} strokeWidth={t} />
      ))}
    </g>
  );
}

// Muret de pierre seche : deux rangs de pierres arrondies, posees en quinconce.
function Muret({ points, k }: { points: Pt[]; k: number }) {
  const pierres: { x: number; y: number; c: string }[] = [];
  const pas = 13 * k;
  let n = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[i + 1];
    const m = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / pas));
    for (let j = 0; j < m; j++) {
      const f = j / m;
      const x = ax + (bx - ax) * f;
      const y = ay + (by - ay) * f;
      pierres.push({ x, y, c: n % 3 ? C.pierre : C.pierreClaire });
      pierres.push({ x: x + pas / 2, y: y - 8 * k, c: n % 2 ? C.pierreClaire : C.pierreFonce });
      n++;
    }
  }
  pierres.sort((p, q) => p.y - q.y);
  return (
    <g>
      {pierres.map((p, i) => (
        <rect key={i} x={p.x - 7 * k} y={p.y - 6 * k} width={14 * k} height={10 * k} rx={4 * k} fill={p.c} stroke={ENCRE} strokeWidth={1.8 * k} />
      ))}
    </g>
  );
}

function Fontaine({ x, y, k }: { x: number; y: number; k: number }) {
  const r = 46 * k;
  const t = 3 * k;
  return (
    <g>
      <ellipse cx={x} cy={y + 4 * k} rx={r * 1.08} ry={r * 0.5} fill="rgba(60,60,40,0.14)" />
      <ellipse cx={x} cy={y} rx={r} ry={r * 0.46} fill={C.pierre} stroke={ENCRE} strokeWidth={t} />
      <ellipse cx={x} cy={y - 4 * k} rx={r * 0.8} ry={r * 0.33} fill={C.mer} stroke={ENCRE} strokeWidth={t * 0.8} />
      <path d={`M ${x - r * 0.5} ${y - 4 * k} q ${r * 0.25} ${-r * 0.08} ${r * 0.45} 0`} stroke={C.blanc} strokeWidth={2 * k} fill="none" strokeLinecap="round" />
      <rect x={x - 6 * k} y={y - r * 0.95} width={12 * k} height={r * 0.9} rx={4 * k} fill={C.pierre} stroke={ENCRE} strokeWidth={t * 0.9} />
      <ellipse cx={x} cy={y - r * 0.95} rx={r * 0.38} ry={r * 0.15} fill={C.pierre} stroke={ENCRE} strokeWidth={t * 0.9} />
      <path
        d={`M ${x} ${y - r * 1.05} C ${x - r * 0.1} ${y - r * 1.5} ${x - r * 0.45} ${y - r * 1.4} ${x - r * 0.55} ${y - r * 0.9} M ${x} ${y - r * 1.05} C ${x + r * 0.1} ${y - r * 1.5} ${x + r * 0.45} ${y - r * 1.4} ${x + r * 0.55} ${y - r * 0.9}`}
        stroke="#6CC3E8"
        strokeWidth={4 * k}
        fill="none"
        strokeLinecap="round"
      />
      <circle cx={x} cy={y - r * 1.35} r={4 * k} fill="#6CC3E8" stroke={ENCRE} strokeWidth={1.6 * k} />
    </g>
  );
}

// Fumee d'une cheminee : trois bouffees qui montent et s'effacent (CSS).
function Fumee({ x, y, k, i }: { x: number; y: number; k: number; i: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 1, 2].map((j) => (
        <circle
          key={j}
          className="kk-vs-anim kk-vs-fumee"
          style={{ animationDelay: `${-(j * 1.4 + i * 0.7)}s` }}
          cx={0}
          cy={0}
          r={6 * k}
          fill="#F4F4F2"
          stroke="#9AA0A6"
          strokeWidth={1.6 * k}
        />
      ))}
    </g>
  );
}

// Maison de village anonyme en trois-quarts : pignon de face (porte), long
// pan sur le cote (fenetres a volets), toit d'ardoise, de chaume ou de tuiles.
function cheminee(m: MaisonDecor): Pt {
  const L = m.longue ? 78 : 50;
  return [L * 0.62 - 5, -68 - 0.2 * (L * 0.62)];
}

// Sortie de la fumee (coordonnees de scene).
function sortieFumee(m: MaisonDecor, k: number): Pt {
  const [cx, cy] = cheminee(m);
  const u = m.s * k;
  return [m.x + (m.sens ?? 1) * (cx + 4.5) * u, m.y + (cy - 10) * u];
}

function Maison({ m, k, i }: { m: MaisonDecor; k: number; i: number }) {
  void i;
  const u = m.s * k;
  const t = 2.8 * k;
  const L = m.longue ? 78 : 50; // longueur du pan
  const [murC, murO] = MURS[m.mur ?? "blanc"];
  const [toitC, toitO] = TOITS[m.toit];
  const volet = VOLETS[i % VOLETS.length];
  const pente = -0.2; // le pan fuit vers le haut a droite
  const P = (x: number, y: number): string => `${(x * u).toFixed(1)} ${(y * u).toFixed(1)}`;
  const cote = (x: number, y: number): string => P(x, y + pente * (x + 5));
  const nFen = m.longue ? 3 : 2;
  const chem = cheminee(m);
  return (
    <g transform={`translate(${m.x} ${m.y}) scale(${m.sens ?? 1} 1)`}>
      <ellipse cx={(L / 2 - 10) * u} cy={2 * u} rx={(L / 2 + 34) * u} ry={10 * u} fill="rgba(50,80,30,0.2)" />
      {/* pan lateral (a l'ombre) */}
      <path d={`M ${P(-5, 0)} L ${cote(L - 5, 0)} L ${cote(L - 5, -38)} L ${P(-5, -38)} Z`} fill={murO} stroke={ENCRE} strokeWidth={t} strokeLinejoin="round" />
      {Array.from({ length: nFen }, (_, j) => {
        const fx = 6 + (j * (L - 16)) / nFen + (L - 16) / nFen / 2 - 5;
        return (
          <g key={j}>
            <path d={`M ${cote(fx - 5, -14)} L ${cote(fx - 1, -14)} L ${cote(fx - 1, -28)} L ${cote(fx - 5, -28)} Z`} fill={volet} stroke={ENCRE} strokeWidth={t * 0.6} />
            <path d={`M ${cote(fx, -14)} L ${cote(fx + 9, -14)} L ${cote(fx + 9, -28)} L ${cote(fx, -28)} Z`} fill="#BFE3F5" stroke={ENCRE} strokeWidth={t * 0.7} />
            <path d={`M ${cote(fx + 10, -14)} L ${cote(fx + 14, -14)} L ${cote(fx + 14, -28)} L ${cote(fx + 10, -28)} Z`} fill={volet} stroke={ENCRE} strokeWidth={t * 0.6} />
          </g>
        );
      })}
      {/* pignon de face (eclaire) */}
      <path d={`M ${P(-45, 0)} L ${P(-5, 0)} L ${P(-5, -38)} L ${P(-25, -60)} L ${P(-45, -38)} Z`} fill={murC} stroke={ENCRE} strokeWidth={t} strokeLinejoin="round" />
      {m.mur === "pierre" && (
        <path d={`M ${P(-40, -10)} h ${8 * u} M ${P(-18, -30)} h ${7 * u} M ${P(-36, -26)} h ${6 * u}`} stroke={C.pierreFonce} strokeWidth={t * 0.8} strokeLinecap="round" />
      )}
      <path d={`M ${P(-31, 0)} L ${P(-31, -16)} Q ${P(-25, -24)} ${P(-19, -16)} L ${P(-19, 0)} Z`} fill={C.boisFonce} stroke={ENCRE} strokeWidth={t * 0.8} strokeLinejoin="round" />
      <rect x={-29 * u} y={-46 * u} width={8 * u} height={8 * u} rx={1.5 * u} fill="#BFE3F5" stroke={ENCRE} strokeWidth={t * 0.6} />
      {/* toit : pan lateral puis rive du pignon */}
      <path d={`M ${P(-25, -63)} L ${cote(L - 25, -63)} L ${cote(L + 1, -36)} L ${P(-1, -35)} Z`} fill={toitO} stroke={ENCRE} strokeWidth={t} strokeLinejoin="round" />
      {m.toit === "ardoise" && (
        <path d={`M ${P(-14, -50)} L ${cote(L - 14, -50)}`} stroke={toitC} strokeWidth={t * 0.9} strokeLinecap="round" />
      )}
      {m.toit === "tuile" && <path d={`M ${P(-14, -50)} L ${cote(L - 14, -50)}`} stroke={toitC} strokeWidth={t * 0.9} strokeDasharray={`${4 * u} ${5 * u}`} />}
      <path d={`M ${P(-50, -35)} L ${P(-25, -65)} L ${P(-20, -62)} L ${P(-44, -35)} Z`} fill={toitC} stroke={ENCRE} strokeWidth={t} strokeLinejoin="round" />
      <path d={`M ${P(-25, -65)} L ${P(-1, -36)} L ${P(-6, -35)} L ${P(-25, -59)} Z`} fill={toitC} stroke={ENCRE} strokeWidth={t} strokeLinejoin="round" />
      {/* cheminee */}
      <path
        d={`M ${P(chem[0], chem[1] + 12)} L ${P(chem[0], chem[1] - 6)} L ${P(chem[0] + 9, chem[1] - 6)} L ${P(chem[0] + 9, chem[1] + 10)} Z`}
        fill={MURS.pierre[1]}
        stroke={ENCRE}
        strokeWidth={t * 0.9}
        strokeLinejoin="round"
      />
    </g>
  );
}

// Potager : terre, rangs de legumes, petite cloture.
function Jardin({ x, y, w, h, k }: { x: number; y: number; w: number; h: number; k: number }) {
  const rangs = Math.max(2, Math.round(h / (12 * k)));
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={5 * k} fill="#C9A27A" stroke={ENCRE} strokeWidth={2.4 * k} />
      {Array.from({ length: rangs }, (_, r) => {
        const yy = y + ((r + 0.6) * h) / rangs;
        const n = Math.max(3, Math.round(w / (14 * k)));
        return Array.from({ length: n }, (_, j) => (
          <circle key={`${r}-${j}`} cx={x + ((j + 0.5) * w) / n} cy={yy - 2 * k} r={4.4 * k} fill={r % 2 ? "#7CC25E" : "#5FA84B"} stroke={ENCRE} strokeWidth={1.4 * k} />
        ));
      })}
      <Barriere
        points={[
          [x, y + h],
          [x + w, y + h],
        ]}
        k={k * 0.8}
      />
    </g>
  );
}

// Lavoir couvert : bassin de pierre sous un petit toit d'ardoise sur poteaux.
function Lavoir({ x, y, s, k }: { x: number; y: number; s: number; k: number }) {
  const u = s * k;
  const t = 2.8 * k;
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={0} cy={4 * u} rx={52 * u} ry={10 * u} fill="rgba(50,80,30,0.2)" />
      <rect x={-44 * u} y={-16 * u} width={88 * u} height={18 * u} rx={4 * u} fill={C.pierre} stroke={ENCRE} strokeWidth={t} />
      <rect x={-36 * u} y={-13 * u} width={72 * u} height={9 * u} rx={3 * u} fill={C.mer} stroke={ENCRE} strokeWidth={t * 0.7} />
      {[-40, 40].map((px) => (
        <rect key={px} x={(px - 3) * u} y={-52 * u} width={6 * u} height={40 * u} rx={2 * u} fill={C.bois} stroke={ENCRE} strokeWidth={t * 0.8} />
      ))}
      <path d={`M ${-54 * u} ${-48 * u} L ${-30 * u} ${-70 * u} L ${30 * u} ${-70 * u} L ${54 * u} ${-48 * u} Z`} fill={TOITS.ardoise[0]} stroke={ENCRE} strokeWidth={t} strokeLinejoin="round" />
      <path d={`M ${-42 * u} ${-58 * u} H ${42 * u}`} stroke={TOITS.ardoise[1]} strokeWidth={t * 0.9} strokeLinecap="round" />
    </g>
  );
}

function Mouton({ x, y, s, sens = 1, k }: { x: number; y: number; s: number; sens?: 1 | -1; k: number }) {
  const u = s * k;
  const t = 2.2 * k;
  return (
    <g transform={`translate(${x} ${y}) scale(${sens} 1)`}>
      <ellipse cx={0} cy={2 * u} rx={18 * u} ry={4 * u} fill="rgba(50,80,30,0.2)" />
      {[-8, 6].map((lx) => (
        <path key={lx} d={`M ${lx * u} ${-6 * u} V ${1 * u}`} stroke={ENCRE} strokeWidth={4 * u} strokeLinecap="round" />
      ))}
      <path
        d={`M ${-16 * u} ${-10 * u} C ${-20 * u} ${-20 * u} ${-8 * u} ${-26 * u} ${-2 * u} ${-21 * u} C ${4 * u} ${-28 * u} ${16 * u} ${-24 * u} ${15 * u} ${-15 * u} C ${20 * u} ${-10 * u} ${14 * u} ${-2 * u} ${6 * u} ${-4 * u} C ${0 * u} ${0 * u} ${-10 * u} ${0 * u} ${-12 * u} ${-4 * u} C ${-18 * u} ${-4 * u} ${-20 * u} ${-8 * u} ${-16 * u} ${-10 * u} Z`}
        fill={C.blanc}
        stroke={ENCRE}
        strokeWidth={t}
        strokeLinejoin="round"
      />
      <ellipse cx={17 * u} cy={-15 * u} rx={5.5 * u} ry={7 * u} fill="#4A4A4A" stroke={ENCRE} strokeWidth={t * 0.8} />
    </g>
  );
}

// Corde a linge : deux poteaux, une corde et du linge qui flotte (CSS).
function Linge({ a, b, k, i }: { a: Pt; b: Pt; k: number; i: number }) {
  const h = 40 * k;
  const t = 2.4 * k;
  const milieu: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - h + 8 * k];
  const couleurs = ["#7FB5E0", "#FFFFFF", "#F48FB1", "#F2C35B"];
  return (
    <g>
      {[a, b].map(([x, y], j) => (
        <rect key={j} x={x - 2.5 * k} y={y - h} width={5 * k} height={h} rx={2 * k} fill={C.bois} stroke={ENCRE} strokeWidth={t * 0.8} />
      ))}
      <path d={`M ${a[0]} ${a[1] - h + 2 * k} Q ${milieu[0]} ${milieu[1] + 8 * k} ${b[0]} ${b[1] - h + 2 * k}`} stroke={ENCRE} strokeWidth={1.6 * k} fill="none" />
      {couleurs.map((c, j) => {
        const f = (j + 1) / (couleurs.length + 1);
        const x = a[0] + (b[0] - a[0]) * f;
        const y = a[1] - h + 2 * k + 6 * k * Math.sin(Math.PI * f) + (b[1] - a[1]) * f;
        return (
          <g key={j} transform={`translate(${x} ${y})`}>
            <rect className="kk-vs-anim kk-vs-linge" style={{ animationDelay: `${-(j + i) * 0.6}s` }} x={-6 * k} y={0} width={12 * k} height={(j % 2 ? 13 : 17) * k} rx={2 * k} fill={c} stroke={ENCRE} strokeWidth={1.6 * k} />
          </g>
        );
      })}
    </g>
  );
}

// Petit drapeau (fanion) qui flotte.
function Drapeau({ x, y, s, c, k, i }: { x: number; y: number; s: number; c: string; k: number; i: number }) {
  const u = s * k;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M 0 0 V ${-46 * u}`} stroke={ENCRE} strokeWidth={4.4 * u} strokeLinecap="round" />
      <path d={`M 0 0 V ${-46 * u}`} stroke={C.blanc} strokeWidth={1.8 * u} strokeLinecap="round" />
      <path
        className="kk-vs-anim kk-vs-drapeau"
        style={{ animationDelay: `${-i * 0.5}s` }}
        d={`M ${1 * u} ${-46 * u} L ${24 * u} ${-39 * u} L ${1 * u} ${-31 * u} Z`}
        fill={c}
        stroke={ENCRE}
        strokeWidth={2 * u}
        strokeLinejoin="round"
      />
    </g>
  );
}

// Haut du sol (sous les lointains) : une ligne douce et ondulee.
function horizon(largeur: number, y: number): string {
  const n = 5;
  const pas = largeur / n;
  let d = `M 0 ${y}`;
  for (let i = 0; i < n; i++) {
    const x0 = i * pas;
    d += ` C ${x0 + pas * 0.3} ${y - 10} ${x0 + pas * 0.7} ${y + 8} ${x0 + pas} ${y + (i % 2 ? -3 : 4)}`;
  }
  return d;
}

// Points regulierement espaces le long d'une ligne brisee (buissons d'une haie).
function buissons(points: Pt[], r: number): Pt[] {
  const res: Pt[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / (r * 1.3)));
    for (let j = i === 0 ? 0 : 1; j <= n; j++) res.push([ax + ((bx - ax) * j) / n, ay + ((by - ay) * j) / n]);
  }
  return res;
}

// Champ (quadrilatere) avec ses sillons.
function Champ({ points, teinte, k }: { points: Pt[]; teinte: string; k: number }) {
  const [a, b, c, d] = points;
  const lerp = (p: Pt, q: Pt, f: number): Pt => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
  const sillons = [0.2, 0.4, 0.6, 0.8].map((f) => {
    const p = lerp(a, d, f);
    const q = lerp(b, c, f);
    return `M ${p[0] + 6 * k} ${p[1]} L ${q[0] - 6 * k} ${q[1]}`;
  });
  return (
    <g>
      <path d={poly(points)} fill={teinte} stroke={ENCRE} strokeWidth={2.6 * k} strokeLinejoin="round" />
      <path d={sillons.join(" ")} stroke="rgba(120,90,40,0.3)" strokeWidth={2.4 * k} strokeLinecap="round" fill="none" />
    </g>
  );
}

// Sol sous un batiment : une tache douce (bord fondu, sans contour) de pave,
// de terre battue ou d'herbe plus claire, et une ombre portee douce.
function SolBatiment({ b, uid }: { b: EmplacementBatiment; uid: string }) {
  const s = b.taille;
  const sol = b.sol ?? "terre";
  const fond = sol === "pave" ? "pave" : sol === "herbe" ? "herbe" : "terre";
  return (
    <g>
      {sol !== "quai" && sol !== "rocher" && (
        <ellipse cx={b.x} cy={b.y - s * 0.045} rx={s * 0.45} ry={s * 0.115} fill={`url(#sol-${fond}${uid})`} />
      )}
      {sol === "pave" && <ellipse cx={b.x} cy={b.y - s * 0.045} rx={s * 0.38} ry={s * 0.085} fill={`url(#paves${uid})`} opacity={0.7} />}
      <ellipse cx={b.x + s * 0.04} cy={b.y - s * 0.012} rx={s * 0.36} ry={s * 0.055} fill={`url(#ombre${uid})`} />
    </g>
  );
}

// Taches d'herbe (sans contour) et touffes, placees au hasard (deterministe).
function TexturePre({ W, H, haut, k }: { W: number; H: number; haut: number; k: number }) {
  const r = hasard(7);
  const taches = Array.from({ length: Math.round((W * H) / 90000) }, (_, i) => ({
    x: r() * W,
    y: haut + r() * (H - haut),
    rx: (60 + r() * 120) * k,
    ry: (18 + r() * 30) * k,
    c: C.herbeTaches[i % C.herbeTaches.length],
  }));
  const touffes = Array.from({ length: Math.round((W * H) / 9000) }, () => [r() * W, haut + 20 + r() * (H - haut)] as Pt);
  return (
    <g>
      {taches.map((t, i) => (
        <ellipse key={i} cx={t.x} cy={t.y} rx={t.rx} ry={t.ry} fill={t.c} opacity={0.8} />
      ))}
      <path
        d={touffes.map(([x, y]) => `M ${x - 5 * k} ${y} l ${2 * k} ${-7 * k} M ${x} ${y} l 0 ${-9 * k} M ${x + 5 * k} ${y} l ${-2 * k} ${-7 * k}`).join(" ")}
        stroke={C.touffe}
        strokeWidth={2.2 * k}
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

// Vagues stylisees (petites crêtes) sur toute la mer (decoupees par la mer).
function Vagues({ W, H, haut, k }: { W: number; H: number; haut: number; k: number }) {
  const r = hasard(11);
  const n = Math.round((W * (H - haut)) / 7000);
  const cretes = Array.from({ length: n }, () => [r() * W, haut + r() * (H - haut)] as Pt);
  const w = 14 * k;
  return (
    <path
      d={cretes.map(([x, y]) => `M ${x - w} ${y} q ${w * 0.5} ${-w * 0.6} ${w} 0 q ${w * 0.5} ${-w * 0.6} ${w} 0`).join(" ")}
      stroke={C.blanc}
      strokeWidth={2.6 * k}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
      opacity={0.85}
    />
  );
}

// --------------------------------------------------------------------------

type ObjetProfondeur = { y: number; el: ReactNode };

function DecorVillageBrut({ scene }: { scene: SceneVillage }) {
  const uid = useId().replace(/:/g, "");
  const { largeur: W, hauteur: H, decor: D } = scene;
  const k = D.trait / 3;
  // Ligne du rivage = debut du trace de la mer (avant les bords droits « L »).
  const rivage = D.mer.split(" L ")[0];
  const t = D.trait;

  // Forets : rangs serres d'arbres, du fond vers l'avant.
  const arbresForet: { x: number; y: number; s: number; v: number }[] = [];
  D.forets.forEach((f, fi) => {
    const r = hasard(100 + fi);
    const pas = 34 * f.s * k;
    for (let rang = 0; rang < f.rangs; rang++)
      for (let x = f.x0 + (rang % 2) * pas * 0.5; x <= f.x1; x += pas * (0.85 + r() * 0.3))
        arbresForet.push({ x, y: f.y + rang * 22 * k + r() * 8 * k, s: f.s * (0.85 + r() * 0.3), v: Math.floor(r() * 6) });
  });

  // Petits objets tries du fond vers l'avant (le plus haut est dessine d'abord).
  const objets: ObjetProfondeur[] = [
    ...D.arbres.map((a, i) => ({ y: a.y, el: <Arbre key={`a${i}`} {...a} k={k} /> })),
    ...D.vergers.flatMap((v, vi) =>
      Array.from({ length: v.cols * v.rows }, (_, j) => {
        const x = v.x + (j % v.cols) * v.pas + (Math.floor(j / v.cols) % 2) * v.pas * 0.5;
        const y = v.y + Math.floor(j / v.cols) * v.pas * 0.8;
        return { y, el: <Arbre key={`v${vi}-${j}`} x={x} y={y} s={0.62} k={k} fruits /> };
      }),
    ),
    ...D.fleurs.map((f, i) => ({ y: f.y, el: <Fleurs key={`f${i}`} {...f} k={k} /> })),
    ...D.bancs.map((b, i) => ({ y: b.y, el: <Banc key={`b${i}`} {...b} k={k} /> })),
    ...D.lampadaires.map((l, i) => ({ y: l.y, el: <Lampadaire key={`l${i}`} {...l} k={k} /> })),
    ...D.rochers.map((r, i) => ({ y: r.y, el: <Rocher key={`r${i}`} {...r} k={k} /> })),
    ...D.barrieres.map((p, i) => ({ y: Math.max(...p.map((q) => q[1])), el: <Barriere key={`br${i}`} points={p} k={k} /> })),
    ...D.murets.map((p, i) => ({ y: Math.min(...p.map((q) => q[1])), el: <Muret key={`mu${i}`} points={p} k={k} /> })),
    ...D.maisons.map((m, i) => ({ y: m.y, el: <Maison key={`m${i}`} m={m} k={k} i={i} /> })),
    ...D.jardins.map((j, i) => ({ y: j.y, el: <Jardin key={`j${i}`} {...j} k={k} /> })),
    ...D.moutons.map((m, i) => ({ y: m.y, el: <Mouton key={`mo${i}`} {...m} k={k} /> })),
    ...D.linges.map((l, i) => ({ y: Math.max(l.a[1], l.b[1]), el: <Linge key={`li${i}`} {...l} k={k} i={i} /> })),
    ...(D.lavoir ? [{ y: D.lavoir.y, el: <Lavoir key="lavoir" {...D.lavoir} k={k} /> }] : []),
  ].sort((a, b) => a.y - b.y);

  return (
    <svg className="kk-vs-decor" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={`mer${uid}`}>
          <path d={D.mer} />
        </clipPath>
        <pattern id={`paves${uid}`} width={26 * k} height={16 * k} patternUnits="userSpaceOnUse">
          <rect x={1.5 * k} y={1.5 * k} width={23 * k} height={13 * k} rx={5 * k} fill={C.pave} opacity={0.55} />
        </pattern>
        <pattern id={`quai${uid}`} width={34 * k} height={18 * k} patternUnits="userSpaceOnUse">
          <rect x={1.5 * k} y={1.5 * k} width={31 * k} height={15 * k} rx={3 * k} fill={C.pierreClaire} stroke={C.pierreFonce} strokeWidth={1.4 * k} />
        </pattern>
        <linearGradient id={`ciel${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.cielHaut} />
          <stop offset="1" stopColor={C.cielBas} />
        </linearGradient>
        <radialGradient id={`soleil${uid}`}>
          <stop offset="0" stopColor="#FFF6CF" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#FFF1C4" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FFF1C4" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`merDegrade${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.mer} />
          <stop offset="1" stopColor={C.merProfond} />
        </linearGradient>
        <linearGradient id={`colline${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="0.6" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="1" stopColor="#3C6E28" stopOpacity="0.1" />
        </linearGradient>
        {(
          [
            ["pave", C.place],
            ["terre", C.terre],
            ["herbe", "#DDF2B6"],
          ] as const
        ).map(([nom, c]) => (
          <radialGradient key={nom} id={`sol-${nom}${uid}`}>
            <stop offset="0" stopColor={c} />
            <stop offset="0.72" stopColor={c} />
            <stop offset="1" stopColor={c} stopOpacity="0" />
          </radialGradient>
        ))}
        <radialGradient id={`ombre${uid}`}>
          <stop offset="0" stopColor="#2E4A1C" stopOpacity="0.28" />
          <stop offset="0.65" stopColor="#2E4A1C" stopOpacity="0.14" />
          <stop offset="1" stopColor="#2E4A1C" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Ciel, lumiere douce, lointains */}
      <rect x={0} y={0} width={W} height={D.ciel + 60} fill={`url(#ciel${uid})`} />
      <circle cx={D.soleil.x} cy={D.soleil.y} r={W * 0.16} fill={`url(#soleil${uid})`} />
      {D.lointains.map((d, i) => (
        <path key={i} d={d} fill={C.lointain} stroke={ENCRE} strokeWidth={t * 0.8} strokeLinejoin="round" />
      ))}
      <path d={`${horizon(W, D.ciel + 12)} L ${W} ${H} L 0 ${H} Z`} fill={C.herbe} stroke={ENCRE} strokeWidth={t} strokeLinejoin="round" />

      {/* Collines et buttes (la premiere porte la foret) */}
      {D.collines.map((c, i) => (
        <g key={i}>
          <path d={c.d} fill={c.teinte ?? "#B6DC8C"} stroke={ENCRE} strokeWidth={t} strokeLinejoin="round" />
          <path d={c.d} fill={`url(#colline${uid})`} />
          {i === 0 && arbresForet.map((a, j) => <ArbreForet key={j} {...a} k={k} />)}
        </g>
      ))}
      <TexturePre W={W} H={H} haut={D.ciel + 120 * k} k={k} />
      {D.champs.map((c, i) => (
        <Champ key={i} {...c} k={k} />
      ))}

      {/* Parc du kiosque */}
      {D.parc && <ellipse cx={D.parc.cx} cy={D.parc.cy} rx={D.parc.rx} ry={D.parc.ry} fill={C.herbeParc} opacity={0.8} />}

      {/* Mer, plage, ecume, vagues */}
      <path d={D.plage} fill={C.plage} stroke={ENCRE} strokeWidth={t * 0.8} strokeLinejoin="round" />
      <path d={D.mer} fill={`url(#merDegrade${uid})`} stroke={ENCRE} strokeWidth={t} strokeLinejoin="round" />
      <g clipPath={`url(#mer${uid})`}>
        <path d={rivage} transform={`translate(0 ${10 * k})`} fill="none" stroke={C.merClair} strokeWidth={16 * k} />
      </g>
      {D.ilots.map((e, i) => (
        <g key={i}>
          <ellipse cx={e.cx} cy={e.cy + e.ry * 0.3} rx={e.rx * 1.08} ry={e.ry * 1.05} fill="none" stroke={C.ecume} strokeWidth={5 * k} opacity={0.9} />
          <path
            d={`M ${e.cx - e.rx} ${e.cy + e.ry * 0.35} C ${e.cx - e.rx * 1.05} ${e.cy - e.ry * 0.6} ${e.cx - e.rx * 0.5} ${e.cy - e.ry * 1.25} ${e.cx - e.rx * 0.05} ${e.cy - e.ry * 1.05} C ${e.cx + e.rx * 0.45} ${e.cy - e.ry * 1.3} ${e.cx + e.rx * 1.05} ${e.cy - e.ry * 0.7} ${e.cx + e.rx} ${e.cy + e.ry * 0.35} C ${e.cx + e.rx * 0.6} ${e.cy + e.ry * 0.9} ${e.cx - e.rx * 0.6} ${e.cy + e.ry * 0.9} ${e.cx - e.rx} ${e.cy + e.ry * 0.35} Z`}
            fill={C.pierreFonce}
            stroke={ENCRE}
            strokeWidth={t}
            strokeLinejoin="round"
          />
          <path
            d={`M ${e.cx - e.rx * 0.85} ${e.cy} C ${e.cx - e.rx * 0.7} ${e.cy - e.ry * 0.9} ${e.cx + e.rx * 0.5} ${e.cy - e.ry * 1.1} ${e.cx + e.rx * 0.85} ${e.cy - e.ry * 0.1} C ${e.cx + e.rx * 0.4} ${e.cy + e.ry * 0.35} ${e.cx - e.rx * 0.4} ${e.cy + e.ry * 0.35} ${e.cx - e.rx * 0.85} ${e.cy} Z`}
            fill={C.pierre}
            stroke={ENCRE}
            strokeWidth={t * 0.8}
            strokeLinejoin="round"
          />
          <path d={`M ${e.cx - e.rx * 0.4} ${e.cy - e.ry * 0.55} q ${e.rx * 0.2} ${-e.ry * 0.2} ${e.rx * 0.45} ${-e.ry * 0.1}`} stroke={C.blanc} strokeWidth={2.6 * k} fill="none" strokeLinecap="round" opacity={0.7} />
        </g>
      ))}

      {/* Riviere */}
      <path d={cheminLisse(D.riviere.points)} fill="none" stroke={ENCRE} strokeWidth={D.riviere.largeur + 2 * t} strokeLinecap="round" strokeLinejoin="round" />
      <path d={cheminLisse(D.riviere.points)} fill="none" stroke={C.mer} strokeWidth={D.riviere.largeur} strokeLinecap="round" strokeLinejoin="round" />
      <path d={cheminLisse(D.riviere.points)} fill="none" stroke={C.merClair} strokeWidth={D.riviere.largeur * 0.35} strokeLinecap="round" strokeLinejoin="round" opacity={0.7} />

      {/* Quai de pierre et digue */}
      <path d={poly(D.quai)} fill={C.pierre} stroke={ENCRE} strokeWidth={t} strokeLinejoin="round" />
      <path d={poly(D.quai)} fill={`url(#quai${uid})`} opacity={0.8} />
      <path d={cheminLisse(D.digue)} fill="none" stroke={ENCRE} strokeWidth={D.largeurRoute * 0.9 + 2 * t} strokeLinecap="round" strokeLinejoin="round" />
      <path d={cheminLisse(D.digue)} fill="none" stroke={C.pierre} strokeWidth={D.largeurRoute * 0.9} strokeLinecap="round" strokeLinejoin="round" />
      <path d={cheminLisse(D.digue)} fill="none" stroke={C.pierreFonce} strokeWidth={D.largeurRoute * 0.5} strokeDasharray={`${8 * k} ${10 * k}`} />

      {/* Routes : tous les bords, puis tout le sable (jonctions propres) */}
      {D.routes.map((r, i) => (
        <path key={`b${i}`} d={cheminLisse(r)} fill="none" stroke={C.bordRoute} strokeWidth={D.largeurRoute + 2 * t} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {D.routes.map((r, i) => (
        <path key={`s${i}`} d={cheminLisse(r)} fill="none" stroke={C.sable} strokeWidth={D.largeurRoute} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {D.ponts.map((p, i) => (
        <Pont key={i} {...p} k={k} />
      ))}
      <Ponton {...D.ponton} k={k} />

      {/* Place pavee */}
      <ellipse cx={D.place.cx} cy={D.place.cy} rx={D.place.rx} ry={D.place.ry} fill={C.place} stroke={ENCRE} strokeWidth={t} />
      <ellipse cx={D.place.cx} cy={D.place.cy} rx={D.place.rx - 4 * k} ry={D.place.ry - 4 * k} fill={`url(#paves${uid})`} />
      <ellipse
        cx={D.place.cx}
        cy={D.place.cy}
        rx={D.place.rx * 0.62}
        ry={D.place.ry * 0.62}
        fill="none"
        stroke={C.pave}
        strokeWidth={4 * k}
        strokeDasharray={`${10 * k} ${8 * k}`}
      />

      {/* Haies : une rangee de buissons ronds (contours d'abord, puis le vert). */}
      {D.haies.map((h, i) => {
        const b = buissons(h, 15 * k);
        return (
          <g key={i}>
            {b.map(([x, y], j) => (
              <circle key={`c${j}`} cx={x} cy={y} r={15 * k + t} fill={ENCRE} />
            ))}
            {b.map(([x, y], j) => (
              <circle key={`v${j}`} cx={x} cy={y} r={15 * k} fill={j % 3 ? C.haie : "#6DB85A"} />
            ))}
            {b.map(([x, y], j) => (
              <circle key={`r${j}`} cx={x - 5 * k} cy={y - 6 * k} r={4 * k} fill={C.blanc} opacity={0.25} />
            ))}
          </g>
        );
      })}

      {/* Sol et ombre douce sous chaque batiment */}
      {scene.batiments.map((b) => (
        <SolBatiment key={b.id} b={b} uid={uid} />
      ))}

      <Fontaine x={D.place.cx} y={D.place.cy} k={k * 1.1} />
      {objets.map((o) => o.el)}

    </svg>
  );
}

// Couche ANIMEE, separee du decor fixe : sur iPad, seul ce petit dessin est
// redessine a chaque image (le grand decor reste en cache). Coupee si
// l'appareil demande de reduire les animations (CSS).
function DecorAnimeBrut({ scene }: { scene: SceneVillage }) {
  const uid = useId().replace(/:/g, "");
  const { largeur: W, hauteur: H, decor: D } = scene;
  const k = D.trait / 3;
  const rivage = D.mer.split(" L ")[0];
  const hautMer = Math.min(...(rivage.match(/-?\d+(\.\d+)?/g) ?? []).map(Number).filter((_, i) => i % 2 === 1));
  return (
    <svg className="kk-vs-decor kk-vs-decor--anime" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={`merA${uid}`}>
          <path d={D.mer} />
        </clipPath>
      </defs>
      <g className="kk-vs-anim kk-vs-nuages">
        {D.nuages.map((n, i) => (
          <Nuage key={i} {...n} k={k} />
        ))}
      </g>
      <g clipPath={`url(#merA${uid})`}>
        <g className="kk-vs-anim kk-vs-ecume">
          <path d={rivage} transform={`translate(0 ${6 * k})`} fill="none" stroke={C.ecume} strokeWidth={4 * k} strokeLinecap="round" strokeDasharray={`${26 * k} ${10 * k} ${6 * k} ${10 * k}`} />
        </g>
        <g className="kk-vs-anim kk-vs-vagues">
          <Vagues W={W} H={H} haut={hautMer + 30 * k} k={k} />
        </g>
      </g>
      <path
        className="kk-vs-anim kk-vs-courant"
        d={cheminLisse(D.riviere.points)}
        fill="none"
        stroke={C.blanc}
        strokeWidth={2.4 * k}
        strokeDasharray={`${14 * k} ${40 * k}`}
        strokeLinecap="round"
        opacity={0.8}
      />
      {D.maisons.map((m, i) => {
        if (!m.fumee) return null;
        const [x, y] = sortieFumee(m, k);
        return <Fumee key={i} x={x} y={y} k={k * m.s} i={i} />;
      })}
      {D.drapeaux.map((d, i) => (
        <Drapeau key={i} {...d} k={k} i={i} />
      ))}
      {D.barques.map((b, i) => (
        <Barque key={i} {...b} k={k} i={i} />
      ))}
      <g className="kk-vs-anim kk-vs-oiseaux">
        {D.mouettes.map((m, i) => (
          <Mouette key={i} {...m} k={k} />
        ))}
      </g>
    </svg>
  );
}

export const DecorVillage = memo(function DecorVillage({ scene }: { scene: SceneVillage }) {
  return (
    <>
      <DecorVillageBrut scene={scene} />
      <DecorAnimeBrut scene={scene} />
    </>
  );
});
