// Le DECOR de la scene du village, dessine en SVG a partir des donnees du
// format (domain/village/scenes/<format>.ts) : ciel et lointains, collines,
// champs, mer et plage, riviere et ponts, routes, place pavee et fontaine,
// cour, parc, arbres, haies, fleurs, barrieres, bancs, lampadaires, barques,
// mouettes, nuages. Meme style que les dessins des batiments : contours noirs
// nets et reguliers, aplats pastel, formes rondes. Aucun texte, aucun
// personnage. Purement decoratif (aria-hidden).
//
// Seuls la mer et les nuages bougent, tres doucement (CSS, coupe si l'appareil
// demande de reduire les animations).
//
// Refaire le decor pour un autre theme : garder les memes donnees et changer
// les couleurs / primitives ci-dessous (ou fournir un autre composant).

import { memo, useId, type ReactNode } from "react";
import { cheminLisse, type Pt, type SceneVillage } from "../../domain/village/scene";

const ENCRE = "#2b2b2b";
const C = {
  ciel: "#DCF0FA",
  lointain: "#B4D9CF",
  herbe: "#CDEBA6",
  herbeClair: "#D9F1B8",
  herbeParc: "#BFE496",
  mer: "#9FDCF3",
  merClair: "#C4EAF8",
  plage: "#F6E4B6",
  sable: "#F5E7BF",
  bordRoute: "#C6A469",
  place: "#EFE0C0",
  pave: "#E2CFA6",
  pierre: "#D8D2C6",
  pierreFonce: "#B9B1A3",
  bois: "#C99A62",
  boisFonce: "#9A6B3E",
  feuillage: ["#6DB85A", "#5FA84B", "#86C766"],
  haie: "#5FA84B",
  blanc: "#FFFFFF",
} as const;

// --------------------------------------------------------------------------
// Petites primitives (k = echelle des objets : 1 en paysage).

function Arbre({ x, y, s, v = 0, k }: { x: number; y: number; s: number; v?: number; k: number }) {
  const r = 24 * s * k;
  const t = 3 * k;
  const vert = C.feuillage[v % C.feuillage.length];
  return (
    <g>
      <ellipse cx={x} cy={y + 2 * k} rx={r * 0.85} ry={r * 0.28} fill="rgba(60,90,30,0.18)" />
      <rect x={x - 4.5 * s * k} y={y - r * 0.7} width={9 * s * k} height={r * 0.72} rx={3 * k} fill={C.boisFonce} stroke={ENCRE} strokeWidth={t} />
      {v === 2 ? (
        // sapin rond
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
      <circle cx={x - r * 0.35} cy={y - r * (v === 2 ? 1.5 : 1.65)} r={r * 0.22} fill={C.blanc} opacity={0.3} />
    </g>
  );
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

function Barque({ x, y, s, sens = 1, k }: { x: number; y: number; s: number; sens?: 1 | -1; k: number }) {
  const w = 30 * s * k;
  const t = 2.6 * k;
  return (
    <g transform={`translate(${x} ${y}) scale(${sens} 1)`}>
      <path d={`M ${-w * 1.5} ${10 * s * k} q ${w * 1.5} ${8 * s * k} ${w * 3} 0`} stroke={C.blanc} strokeWidth={2.4 * k} fill="none" strokeLinecap="round" opacity={0.8} />
      <path
        d={`M ${-w} ${-6 * s * k} L ${w} ${-6 * s * k} C ${w * 0.8} ${6 * s * k} ${w * 0.5} ${9 * s * k} 0 ${9 * s * k} C ${-w * 0.5} ${9 * s * k} ${-w * 0.8} ${6 * s * k} ${-w} ${-6 * s * k} Z`}
        fill="#F28B6C"
        stroke={ENCRE}
        strokeWidth={t}
        strokeLinejoin="round"
      />
      <path d={`M ${-w * 0.9} ${-6 * s * k} L ${w * 0.9} ${-6 * s * k}`} stroke={C.blanc} strokeWidth={3 * k} />
      <path d={`M ${w * 0.1} ${-6 * s * k} V ${-40 * s * k}`} stroke={ENCRE} strokeWidth={t} strokeLinecap="round" />
      <path d={`M ${w * 0.18} ${-38 * s * k} L ${w * 0.95} ${-10 * s * k} L ${w * 0.18} ${-10 * s * k} Z`} fill={C.blanc} stroke={ENCRE} strokeWidth={t} strokeLinejoin="round" />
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

function Pont({ x, y, angle, longueur, largeur, k }: { x: number; y: number; angle: number; longueur: number; largeur: number; k: number }) {
  const l = longueur / 2;
  const w = largeur / 2;
  const t = 3 * k;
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
      <path d={points.map(([x, y], i) => `${i ? "L" : "M"} ${x} ${y}`).join(" ") + " Z"} fill={teinte} stroke={ENCRE} strokeWidth={2.6 * k} strokeLinejoin="round" />
      <path d={sillons.join(" ")} stroke="rgba(120,90,40,0.35)" strokeWidth={2.4 * k} strokeLinecap="round" fill="none" />
    </g>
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

  // Petits objets tries du fond vers l'avant (le plus haut est dessine d'abord).
  const objets: ObjetProfondeur[] = [
    ...D.arbres.map((a, i) => ({ y: a.y, el: <Arbre key={`a${i}`} {...a} k={k} /> })),
    ...D.fleurs.map((f, i) => ({ y: f.y, el: <Fleurs key={`f${i}`} {...f} k={k} /> })),
    ...D.bancs.map((b, i) => ({ y: b.y, el: <Banc key={`b${i}`} {...b} k={k} /> })),
    ...D.lampadaires.map((l, i) => ({ y: l.y, el: <Lampadaire key={`l${i}`} {...l} k={k} /> })),
    ...D.rochers.map((r, i) => ({ y: r.y, el: <Rocher key={`r${i}`} {...r} k={k} /> })),
    ...D.barrieres.map((p, i) => ({ y: Math.max(...p.map((q) => q[1])), el: <Barriere key={`br${i}`} points={p} k={k} /> })),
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
      </defs>

      {/* Sol, ciel et lointains */}
      <rect x={0} y={0} width={W} height={H} fill={C.herbe} />
      <rect x={0} y={0} width={W} height={D.ciel + 30} fill={C.ciel} />
      {D.lointains.map((d, i) => (
        <path key={i} d={d} fill={C.lointain} stroke={ENCRE} strokeWidth={t * 0.8} strokeLinejoin="round" />
      ))}
      <path d={`${horizon(W, D.ciel + 12)} L ${W} ${H} L 0 ${H} Z`} fill={C.herbe} stroke={ENCRE} strokeWidth={t} strokeLinejoin="round" />
      <g className="kk-vs-nuages">
        {D.nuages.map((n, i) => (
          <Nuage key={i} {...n} k={k} />
        ))}
      </g>

      {/* Taches d'herbe plus claire (texture douce, sans contour) */}
      {[0.18, 0.5, 0.82].map((fx, i) => (
        <ellipse key={i} cx={W * fx} cy={H * (0.35 + 0.22 * i)} rx={W * 0.16} ry={H * 0.05} fill={C.herbeClair} opacity={0.7} />
      ))}

      {/* Collines et buttes */}
      {D.collines.map((c, i) => (
        <g key={i}>
          <path d={c.d} fill={c.teinte ?? "#B6DC8C"} stroke={ENCRE} strokeWidth={t} strokeLinejoin="round" />
        </g>
      ))}
      {D.champs.map((c, i) => (
        <Champ key={i} {...c} k={k} />
      ))}

      {/* Parc du kiosque et cour de l'ecole */}
      <ellipse cx={D.parc.cx} cy={D.parc.cy} rx={D.parc.rx} ry={D.parc.ry} fill={C.herbeParc} stroke="#8CC06A" strokeWidth={t} strokeDasharray={`${8 * k} ${8 * k}`} />

      {/* Mer, plage, vagues */}
      <path d={D.plage} fill={C.plage} stroke={ENCRE} strokeWidth={t * 0.8} strokeLinejoin="round" />
      <path d={D.mer} fill={C.mer} stroke={ENCRE} strokeWidth={t} strokeLinejoin="round" />
      <g clipPath={`url(#mer${uid})`}>
        <path d={rivage} transform={`translate(0 ${14 * k})`} fill="none" stroke={C.merClair} strokeWidth={10 * k} />
        <g className="kk-vs-vagues">
          {[40, 80, 130].map((dy, i) => (
            <path
              key={dy}
              d={rivage}
              transform={`translate(${i * 37 * k} ${dy * k})`}
              fill="none"
              stroke={C.blanc}
              strokeWidth={3 * k}
              strokeLinecap="round"
              strokeDasharray={`${18 * k} ${70 * k}`}
              opacity={0.85}
            />
          ))}
        </g>
      </g>
      {D.ilots.map((e, i) => (
        <g key={i}>
          <ellipse cx={e.cx} cy={e.cy + e.ry * 0.25} rx={e.rx} ry={e.ry} fill={C.pierreFonce} stroke={ENCRE} strokeWidth={t} />
          <ellipse cx={e.cx} cy={e.cy} rx={e.rx * 0.92} ry={e.ry * 0.82} fill={C.pierre} stroke={ENCRE} strokeWidth={t * 0.8} />
        </g>
      ))}

      {/* Riviere */}
      <path d={cheminLisse(D.riviere.points)} fill="none" stroke={ENCRE} strokeWidth={D.riviere.largeur + 2 * t} strokeLinecap="round" strokeLinejoin="round" />
      <path d={cheminLisse(D.riviere.points)} fill="none" stroke={C.mer} strokeWidth={D.riviere.largeur} strokeLinecap="round" strokeLinejoin="round" />
      <path
        d={cheminLisse(D.riviere.points)}
        fill="none"
        stroke={C.blanc}
        strokeWidth={2.4 * k}
        strokeDasharray={`${14 * k} ${40 * k}`}
        strokeLinecap="round"
        opacity={0.8}
      />

      {/* Digue */}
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

      {/* Cour de l'ecole */}
      <path d={D.cour.map(([x, y], i) => `${i ? "L" : "M"} ${x} ${y}`).join(" ") + " Z"} fill={C.place} stroke={ENCRE} strokeWidth={t * 0.8} strokeLinejoin="round" />
      <path d={D.cour.map(([x, y], i) => `${i ? "L" : "M"} ${x} ${y}`).join(" ") + " Z"} fill={`url(#paves${uid})`} />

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

      {/* Ombres douces sous les batiments */}
      {scene.batiments.map((b) => (
        <ellipse key={b.id} cx={b.x} cy={b.y + b.taille * 0.035} rx={b.taille * 0.4} ry={b.taille * 0.1} fill="rgba(50,80,30,0.16)" />
      ))}

      <Fontaine x={D.place.cx} y={D.place.cy} k={k * 1.1} />
      {objets.map((o) => o.el)}

      {D.barques.map((b, i) => (
        <Barque key={i} {...b} k={k} />
      ))}
      {D.mouettes.map((m, i) => (
        <Mouette key={i} {...m} k={k} />
      ))}
    </svg>
  );
}

export const DecorVillage = memo(DecorVillageBrut);
