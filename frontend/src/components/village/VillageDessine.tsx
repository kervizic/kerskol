// Le village DESSINE : les 11 batiments (un par matiere / activite) sur un
// decor simple (herbe, chemin clair, bosquet). Toucher un batiment ouvre sa
// fiche (etape, « encore X pour l'étape suivante », bouton « J'y vais »).
// Un passage d'etape joue une petite fete (une seule fois par passage).
//
// Images : etape COURANTE seulement, chargement differe (loading="lazy"),
// mises en cache a la demande par le service worker (/village/). Repli dessine
// en CSS si une image manque. L'ancien village reste disponible (drapeau
// FEATURE_VILLAGE_DESSINE dans domain/featureFlags.ts).

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Lock } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Mascotte } from "../Mascotte";
import { imageBatiment, NB_ETAPES, texteAlternatif, type BatimentDef, type Destination } from "../../domain/village/batiments";
import { phraseProchaineEtape } from "../../domain/village/etapes";
import type { Fusion } from "../../domain/village/memoire";
import type { BatimentVue } from "./useVillage";

// --------------------------------------------------------------------------
// Image d'un batiment (avec repli si l'image manque ou ne charge pas).

function ImageBatiment({ def, etape, className, eager }: { def: BatimentDef; etape: number; className?: string; eager?: boolean }) {
  const src = imageBatiment(def.id, etape);
  const [ko, setKo] = useState(false);
  useEffect(() => setKo(false), [src]);
  const alt = texteAlternatif(def, etape);
  if (!src || ko) {
    return (
      <span role="img" aria-label={alt} className={`kk-vd-repli ${className ?? ""}`} data-batiment={def.id}>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <ellipse cx="50" cy="82" rx="40" ry="11" fill="#9BCB6B" stroke="#2b2b2b" strokeWidth="3" />
          <path d="M26 78V46h48v32z" fill="#F3E2C2" stroke="#2b2b2b" strokeWidth="3" strokeLinejoin="round" />
          <path d="M20 48L50 22l30 26z" fill="#D9A441" stroke="#2b2b2b" strokeWidth="3" strokeLinejoin="round" />
          <rect x="44" y="60" width="12" height="18" rx="5" fill="#8D5A3B" stroke="#2b2b2b" strokeWidth="2.5" />
        </svg>
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      width={512}
      height={512}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      className={className}
      onError={() => setKo(true)}
    />
  );
}

function PointsEtape({ etape, grand }: { etape: number; grand?: boolean }) {
  return (
    <span className={`kk-vd-points${grand ? " kk-vd-points--grand" : ""}`} aria-hidden="true">
      {Array.from({ length: NB_ETAPES }, (_, i) => (
        <span key={i} className={i < etape ? "kk-vd-point kk-vd-point--plein" : "kk-vd-point"} />
      ))}
    </span>
  );
}

// --------------------------------------------------------------------------
// Decor : chemin sinueux (SVG) qui passe par toutes les cases, en serpentin.
// Un trace par disposition (4, 3 ou 2 colonnes), affiche selon la largeur.

export function cheminSerpent(cols: number, rows: number): string {
  const y = (r: number) => r * 100 + 66; // niveau du socle des batiments
  const xg = 50;
  const xd = cols * 100 - 50;
  let d = `M ${xg - 50} ${y(0)} L ${xd} ${y(0)}`;
  for (let r = 1; r < rows; r++) {
    const versDroite = r % 2 === 0;
    const xFin = versDroite ? xd : xg;
    const xDebut = versDroite ? xg : xd;
    const bosse = versDroite ? -42 : 42;
    d += ` C ${xDebut + bosse} ${y(r - 1)} ${xDebut + bosse} ${y(r)} ${xDebut} ${y(r)} L ${xFin} ${y(r)}`;
  }
  return d;
}

function Chemin({ cols, rows, className }: { cols: number; rows: number; className: string }) {
  const d = cheminSerpent(cols, rows);
  return (
    <svg className={`kk-vd-chemin ${className}`} viewBox={`0 0 ${cols * 100} ${rows * 100}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={d} className="kk-vd-chemin__bord" vectorEffect="non-scaling-stroke" />
      <path d={d} className="kk-vd-chemin__sable" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Arbre({ x, y, s = 1, teinte = "#5FA84B" }: { x: number; y: number; s?: number; teinte?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-4" y="6" width="8" height="18" rx="3" fill="#8D5A3B" stroke="#2b2b2b" strokeWidth="2.5" />
      <circle cx="0" cy="-6" r="20" fill={teinte} stroke="#2b2b2b" strokeWidth="2.5" />
      <circle cx="-7" cy="-12" r="5" fill="#ffffff" opacity="0.25" />
    </g>
  );
}

function Fleurs({ x, y, couleur }: { x: number; y: number; couleur: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[[-8, 0], [0, -6], [8, 1]].map(([dx, dy], i) => (
        <circle key={i} cx={dx} cy={dy} r="4.5" fill={couleur} stroke="#2b2b2b" strokeWidth="1.5" />
      ))}
    </g>
  );
}

// Case decorative (la 12e) : bosquet, fleurs et la mascotte qui salue.
// En paysage (iPad), le bouton « C'est parti ! » vit ici, sous la mascotte,
// pour laisser toute la hauteur aux batiments (ailleurs : bouton du bas).
function Bosquet({ onDemarrer }: { onDemarrer?: () => void }) {
  return (
    <div className="kk-vd-bosquet">
      <div className="kk-vd-bosquet__scene" aria-hidden="true">
      <svg viewBox="0 0 200 160" className="kk-vd-bosquet__decor">
        <ellipse cx="100" cy="128" rx="88" ry="22" fill="#A8D67E" />
        <Arbre x={34} y={92} s={1.25} />
        <Arbre x={170} y={98} s={1} teinte="#4E9A45" />
        <Arbre x={150} y={62} s={0.8} teinte="#6DB85A" />
        <Fleurs x={70} y={134} couleur="#F48FB1" />
        <Fleurs x={126} y={138} couleur="#FFD54F" />
        <Fleurs x={186} y={130} couleur="#90CAF9" />
      </svg>
        <Mascotte expression="coucou" taille={88} decorative className="kk-vd-bosquet__mascotte" />
      </div>
      {onDemarrer && (
        <button type="button" className="kk-btn kk-btn--accent kk-btn--big kk-btn--block kk-vd-bosquet__cta" onClick={onDemarrer}>
          C’est parti !
        </button>
      )}
    </div>
  );
}

// Les fenetres (fiche, fete) s'affichent hors de <ChildTheme> (portail) : on
// leur recopie les couleurs d'accent de l'enfant.
const VARS_ACCENT = ["--kk-accent", "--kk-on-accent", "--kk-accent-text"] as const;
function accentDe(el: HTMLElement | null): CSSProperties {
  const style: Record<string, string> = {};
  if (!el) return style;
  const cs = getComputedStyle(el);
  for (const v of VARS_ACCENT) {
    const val = cs.getPropertyValue(v).trim();
    if (val) style[v] = val;
  }
  return style as CSSProperties;
}

// --------------------------------------------------------------------------
// Fiche d'un batiment.

function libelleDestination(d: Destination): string {
  switch (d.vers) {
    case "bibliotheque":
      return "Ouvrir la bibliothèque";
    case "maison-jeux":
      return "Aller jouer";
    case "defi":
      return "Lancer un défi";
    default:
      return "J'y vais !";
  }
}

function Fiche({ vue, accent, onFermer, onOuvrir }: { vue: BatimentVue; accent: CSSProperties; onFermer: () => void; onOuvrir: (d: Destination) => void }) {
  const { def, etape, cible } = vue;
  return (
    <Dialog open onOpenChange={(o) => !o && onFermer()}>
      <DialogContent style={accent} className="kk-vd-fiche flex max-w-[min(420px,calc(100%-2rem))] flex-col items-center gap-2 text-center">
        <ImageBatiment def={def} etape={etape} className="kk-vd-fiche__image" eager />
        <DialogTitle className="kk-vd-fiche__titre">{def.nom}</DialogTitle>
        <p className="kk-vd-fiche__matiere">{def.libelle}</p>
        <div className="kk-vd-fiche__etape">
          <PointsEtape etape={etape} grand />
          <span>
            Étape {etape} sur {NB_ETAPES}
          </span>
        </div>
        <DialogDescription className="kk-vd-fiche__phrase">
          {cible.ouvert ? phraseProchaineEtape(def, etape, vue.manque) : cible.raison}
        </DialogDescription>
        <div className="kk-vd-fiche__actions">
          {cible.ouvert ? (
            <>
              <button type="button" className="kk-btn kk-btn--accent kk-btn--big kk-btn--block" onClick={() => onOuvrir(cible.destination)}>
                {libelleDestination(cible.destination)}
              </button>
              <button type="button" className="kk-btn kk-btn--block" onClick={onFermer}>
                Rester au village
              </button>
            </>
          ) : (
            <button type="button" className="kk-btn kk-btn--accent kk-btn--block" onClick={onFermer}>
              D'accord
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// --------------------------------------------------------------------------
// Fete de passage d'etape : l'ancien batiment laisse place au nouveau.

const ETINCELLES = [
  [-124, -64], [-100, 34], [-52, -118], [6, -134], [58, -120], [112, -70],
  [128, 20], [-80, 100], [84, 96], [-132, -12], [0, 120], [134, -28],
] as const;

export function FetePassage({ def, de, vers, accent, onFin }: { def: BatimentDef; de: number; vers: number; accent?: CSSProperties; onFin: () => void }) {
  const reduit = useReducedMotion() ?? false;
  // 0 = ancien batiment ; 1 = nouveau batiment ; 2 = texte + bouton.
  const [temps, setTemps] = useState(0);
  useEffect(() => {
    const t1 = window.setTimeout(() => setTemps(1), reduit ? 300 : 900);
    const t2 = window.setTimeout(() => setTemps(2), reduit ? 600 : 1700);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [reduit]);
  const nouveau = temps >= 1;
  return (
    <Dialog open onOpenChange={(o) => !o && onFin()}>
      <DialogContent style={accent} showCloseButton={false} className="kk-vd-fete flex max-w-[min(420px,calc(100%-2rem))] flex-col items-center gap-2 text-center" data-temps={temps}>
        <DialogTitle className="kk-vd-fiche__titre">{nouveau ? "Bravo !" : `${def.nom}…`}</DialogTitle>
        <div className="kk-vd-fete__scene">
          {!reduit && nouveau && (
            <div className="kk-vd-fete__etincelles" aria-hidden="true">
              {ETINCELLES.map(([x, y], i) => (
                <motion.span
                  key={i}
                  className="kk-vd-etincelle"
                  initial={{ x: 0, y: 0, scale: 0.2, opacity: 0 }}
                  animate={{ x, y, scale: [0.3, 1.2, 0.7], opacity: [0, 1, 0] }}
                  transition={{ duration: 1.3, delay: 0.03 * i, ease: "easeOut", times: [0, 0.25, 1] }}
                />
              ))}
            </div>
          )}
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={nouveau ? "nouveau" : "ancien"}
              className="kk-vd-fete__batiment"
              initial={reduit ? { opacity: 0 } : { opacity: 0, scale: 0.55, y: 18 }}
              animate={reduit ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
              exit={reduit ? { opacity: 0 } : { opacity: 0, scale: 0.85, y: 10, filter: "blur(2px)" }}
              transition={reduit ? { duration: 0.25 } : { type: "spring", stiffness: 260, damping: 16 }}
            >
              <ImageBatiment def={def} etape={nouveau ? vers : de} eager />
            </motion.div>
          </AnimatePresence>
        </div>
        <DialogDescription className="kk-vd-fiche__phrase" style={{ visibility: temps >= 2 ? "visible" : "hidden" }}>
          {vers >= NB_ETAPES ? `${def.nom} est magnifique !` : `${def.nom} a grandi : étape ${vers} sur ${NB_ETAPES} !`}
        </DialogDescription>
        <PointsEtape etape={nouveau ? vers : de} grand />
        <button
          type="button"
          className="kk-btn kk-btn--accent kk-btn--big kk-btn--block"
          style={{ visibility: temps >= 2 ? "visible" : "hidden", marginTop: 6 }}
          onClick={onFin}
        >
          Super !
        </button>
      </DialogContent>
    </Dialog>
  );
}

// --------------------------------------------------------------------------

export function VillageDessine({
  batiments,
  passages,
  onOuvrir,
  onDemarrer,
}: {
  batiments: BatimentVue[];
  passages: Fusion["passages"];
  onOuvrir: (d: Destination) => void;
  /** Seance normale (bouton « C'est parti ! » du bosquet, en paysage). */
  onDemarrer?: () => void;
}) {
  const [ouvert, setOuvert] = useState<BatimentVue | null>(null);
  const [fetes, setFetes] = useState(passages);
  useEffect(() => setFetes(passages), [passages]);
  const fete = fetes[0];
  const defFete = fete ? batiments.find((b) => b.def.id === fete.id)?.def : undefined;
  const racine = useRef<HTMLDivElement>(null);
  // Couleurs de l'enfant lues une fois le village affiche (avant : ref vide).
  const [accent, setAccent] = useState<CSSProperties>({});
  useLayoutEffect(() => setAccent(accentDe(racine.current)), []);

  return (
    <div className="kk-vd" data-testid="village-dessine" ref={racine}>
      <Chemin cols={4} rows={3} className="kk-vd-chemin--4" />
      <Chemin cols={3} rows={4} className="kk-vd-chemin--3" />
      <Chemin cols={2} rows={6} className="kk-vd-chemin--2" />
      <ul className="kk-vd-grille" aria-label="Les bâtiments du village">
        {batiments.map((vue) => (
          <li key={vue.def.id} className="kk-vd-case">
            <button
              type="button"
              className={`kk-vd-batiment${vue.cible.ouvert ? "" : " kk-vd-batiment--ferme"}`}
              data-batiment={vue.def.id}
              data-etape={vue.etape}
              onClick={() => setOuvert(vue)}
            >
              <ImageBatiment def={vue.def} etape={vue.etape} className="kk-vd-batiment__image" />
              <span className="kk-vd-etiquette">
                <span className="kk-vd-etiquette__nom">
                  {!vue.cible.ouvert && <Lock size={15} aria-label="fermé" className="kk-vd-etiquette__cadenas" />}
                  {vue.def.libelle}
                </span>
                <PointsEtape etape={vue.etape} />
              </span>
            </button>
          </li>
        ))}
        <li className="kk-vd-case kk-vd-case--bosquet">
          <Bosquet onDemarrer={onDemarrer} />
        </li>
      </ul>

      {ouvert && (
        <Fiche
          vue={ouvert}
          accent={accent}
          onFermer={() => setOuvert(null)}
          onOuvrir={(d) => {
            setOuvert(null);
            onOuvrir(d);
          }}
        />
      )}
      {fete && defFete && !ouvert && (
        <FetePassage key={`${fete.id}-${fete.vers}`} def={defFete} de={fete.de} vers={fete.vers} accent={accent} onFin={() => setFetes((f) => f.slice(1))} />
      )}
    </div>
  );
}
