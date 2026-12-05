// « Maison des jeux » : lieu de l'appli enfant (univers « à la maison »).
// Registre de jeux :
//   * « Relie les fruits » (type grille) : une partie = une grille, difficulte
//     adaptative par palier (1..6) derivee de l'historique.
//   * « Les briques » (type arcade) : une partie = 3 minutes max ou blocage, la
//     vitesse de depart s'adapte prudemment au dernier palier atteint.
// Dans les DEUX cas, une partie coute PRIX_PARTIE bonbons debites a l'ENTREE
// (jeu_jouer, atomique cote serveur). Le bouton « Rejouer » de l'ecran de fin
// des briques REPASSE par la Maison des jeux (nouveau debit), jamais gratuit.
// Chaque partie terminee est journalisee (jeu_terminer) et reste visible dans
// l'espace parent. Apres une partie : retour ici (pas d'enchainement auto).

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Home, PartyPopper } from "lucide-react";
import { BackButton, CardGrid, KkButton, Page, ScreenHeader } from "@/components/kit";
import { Spinner, Feedback } from "../components/ui";
import { Mascotte } from "../components/Mascotte";
import { RelieLesFruits, type ResultatGrille } from "../components/RelieLesFruits";
import { JeuBriques, COULEURS_PIECES } from "../components/JeuBriques";
import type { ResultatPartie } from "../domain/jeux/briques/moteur";
import { universDef } from "../domain/univers";
import { JEUX, grillesDuPalier, type JeuDef } from "../domain/jeux/registre";
import {
  PRIX_PARTIE,
  calculerProgression,
  choisirGrille,
  palierDef,
  type Partie,
} from "../domain/jeux/difficulte";
import {
  palierDepartBriques,
  meilleurScore,
  partiesJouees,
  type PartieBriques,
} from "../domain/jeux/briques/progression";
import type { GrilleRelie } from "../domain/jeux/relie";
import {
  getMonnaie,
  getPartiesJeu,
  getPartiesBriques,
  jouerPartieJeu,
  terminerPartieJeu,
  estSoldeInsuffisant,
  estErreurReseau,
  nouvelleCleJeu,
} from "../lib/api";
import type { Profil } from "../lib/types";

const JEU_RELIE = "relie-les-fruits";
const JEU_BRIQUES = "les-briques";

// Solde insuffisant : message doux + hermine qui encourage (jamais triste).
const MESSAGE_SOLDE = `Il te faut ${PRIX_PARTIE} bonbons. Fais quelques exercices pour en gagner !`;

type Mode = "accueil" | "jeu" | "fin" | "briques";

interface FinInfo {
  montee: boolean;
  descente: boolean;
  nouveauPalier: number;
}

export function MaisonDesJeux({ profil, onExit }: { profil: Profil; onExit: () => void }) {
  const [monnaie, setMonnaie] = useState<number | null>(null);
  const [parties, setParties] = useState<Partie[] | null>(null);
  const [partiesB, setPartiesB] = useState<PartieBriques[] | null>(null);
  const [mode, setMode] = useState<Mode>("accueil");
  const [grille, setGrille] = useState<GrilleRelie | null>(null);
  const [palierAvant, setPalierAvant] = useState(1);
  const [fin, setFin] = useState<FinInfo | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);
  // Vitesse de depart courante des briques + compteur de partie (sert de `key`
  // pour remonter le composant a neuf a chaque nouvelle partie).
  const [briquesDepart, setBriquesDepart] = useState(0);
  const [briquesRun, setBriquesRun] = useState(0);

  const u = universDef(profil.univers);
  // Cle d'idempotence de la TENTATIVE en cours, par jeu. Conservee apres un
  // echec reseau (un nouveau clic rejoue la meme tentative : jamais de double
  // debit) ; renouvelee apres un succes ou un refus du serveur.
  const clesTentative = useRef(new Map<string, string>());

  const charger = useCallback(async () => {
    const [m, p, pb] = await Promise.all([
      getMonnaie(profil.id).catch(() => 0),
      getPartiesJeu(profil.id, JEU_RELIE).catch(() => [] as Partie[]),
      getPartiesBriques(profil.id, JEU_BRIQUES).catch(() => [] as PartieBriques[]),
    ]);
    setMonnaie(m);
    setParties(p);
    setPartiesB(pb);
  }, [profil.id]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const progression = useMemo(
    () => calculerProgression(parties ?? []),
    [parties]
  );

  // Demarre une partie : debit atomique PRIX_PARTIE, puis bascule sur le bon
  // ecran selon le type de jeu. Renvoie true si la partie a demarre.
  const jouer = useCallback(
    async (jeu: JeuDef): Promise<boolean> => {
      if (occupe || monnaie == null || parties == null || partiesB == null) return false;
      setMessage(null);
      if (monnaie < PRIX_PARTIE) {
        setMessage(MESSAGE_SOLDE);
        return false;
      }

      // Pour un jeu de grille, on choisit la grille AVANT de debiter (evite de
      // debiter si plus aucune grille n'est disponible).
      let g: GrilleRelie | null = null;
      let palier = progression.palier;
      if (jeu.type === "grille") {
        const grilles = grillesDuPalier(palier);
        g = choisirGrille(grilles, parties, palier, Math.random());
        if (!g) {
          setMessage("Aucune grille disponible pour le moment.");
          return false;
        }
      }

      setOccupe(true);
      try {
        let cle = clesTentative.current.get(jeu.id);
        if (!cle) {
          cle = nouvelleCleJeu();
          clesTentative.current.set(jeu.id, cle);
        }
        const res = await jouerPartieJeu(profil.id, jeu.id, cle);
        clesTentative.current.delete(jeu.id);
        setMonnaie(res.monnaie);
        if (jeu.type === "grille" && g) {
          setPalierAvant(palier);
          setGrille(g);
          setMode("jeu");
        } else {
          setBriquesDepart(palierDepartBriques(partiesB));
          setBriquesRun((n) => n + 1);
          setMode("briques");
        }
        return true;
      } catch (e) {
        if (!estErreurReseau(e)) clesTentative.current.delete(jeu.id);
        if (estSoldeInsuffisant(e)) {
          setMessage(MESSAGE_SOLDE);
          await charger();
          setMode("accueil");
        } else {
          setMessage("Oups, le jeu n'a pas pu démarrer. Réessaie dans un instant.");
          setMode("accueil");
        }
        return false;
      } finally {
        setOccupe(false);
      }
    },
    [occupe, monnaie, parties, partiesB, progression.palier, profil.id, charger]
  );

  // -------------------------------------------------- Relie les fruits (fin)
  const onTermine = useCallback(
    async (r: ResultatGrille) => {
      if (!grille) return;
      try {
        await terminerPartieJeu({
          profilId: profil.id,
          jeu: JEU_RELIE,
          palier: grille.palier,
          grilleId: grille.id,
          tempsMs: r.tempsMs,
          avecIndice: r.avecIndice,
          abandon: false,
          reussi: true,
        });
      } catch {
        /* on continue : la fete reste bienveillante meme si l'ecriture echoue */
      }
      const p = await getPartiesJeu(profil.id, JEU_RELIE).catch(() => parties ?? []);
      setParties(p);
      const nouveau = calculerProgression(p).palier;
      setFin({
        montee: nouveau > palierAvant,
        descente: nouveau < palierAvant,
        nouveauPalier: nouveau,
      });
      setMode("fin");
      setGrille(null);
    },
    [grille, profil.id, palierAvant, parties]
  );

  const abandonner = useCallback(async () => {
    if (!grille) {
      setMode("accueil");
      return;
    }
    try {
      await terminerPartieJeu({
        profilId: profil.id,
        jeu: JEU_RELIE,
        palier: grille.palier,
        grilleId: grille.id,
        tempsMs: 0,
        avecIndice: false,
        abandon: true,
        reussi: false,
      });
    } catch {
      /* ignore */
    }
    await charger();
    setGrille(null);
    setMode("accueil");
  }, [grille, profil.id, charger]);

  const retourAccueil = useCallback(() => {
    setFin(null);
    setMode("accueil");
  }, []);

  // ------------------------------------------------------------- Les briques
  // Fin d'une partie (blocage ou 3 min) : on journalise (score, lignes, duree,
  // palier atteint) et on recharge l'historique. AUCUN re-debit ici : le debit
  // a eu lieu a l'entree. On reste sur le jeu, qui affiche son ecran de fin.
  const briquesDef = useMemo(() => JEUX.find((j) => j.id === JEU_BRIQUES)!, []);
  const onFiniBriques = useCallback(
    async (res: ResultatPartie) => {
      try {
        await terminerPartieJeu({
          profilId: profil.id,
          jeu: JEU_BRIQUES,
          palier: res.palierAtteint,
          grilleId: "partie",
          tempsMs: res.dureeMs,
          avecIndice: false,
          abandon: false,
          reussi: true,
          score: res.score,
          lignes: res.lignes,
        });
      } catch {
        /* la fete reste bienveillante meme si l'ecriture echoue */
      }
      const pb = await getPartiesBriques(profil.id, JEU_BRIQUES).catch(() => partiesB ?? []);
      setPartiesB(pb);
    },
    [profil.id, partiesB]
  );

  // Partie quittee avant la fin (✕ ou fleche retour) : journalisee en ABANDON
  // (reussi=false) pour apparaitre cote parent. Le debit a deja eu lieu a
  // l'entree ; aucun remboursement, aucun effet sur la vitesse de depart.
  const onAbandonBriques = useCallback(
    async (res: ResultatPartie) => {
      try {
        await terminerPartieJeu({
          profilId: profil.id,
          jeu: JEU_BRIQUES,
          palier: res.palierAtteint,
          grilleId: "partie",
          tempsMs: res.dureeMs,
          avecIndice: false,
          abandon: true,
          reussi: false,
          score: res.score,
          lignes: res.lignes,
        });
      } catch {
        /* ignore : le retour a la Maison des jeux reste immediat */
      }
      const pb = await getPartiesBriques(profil.id, JEU_BRIQUES).catch(() => null);
      if (pb) setPartiesB(pb);
    },
    [profil.id]
  );

  // « Rejouer » depuis l'ecran de fin : REPASSE par le debit (nouvelle partie).
  const rejouerBriques = useCallback(() => {
    void jouer(briquesDef);
  }, [jouer, briquesDef]);

  const quitterBriques = useCallback(() => {
    setMode("accueil");
    void charger();
  }, [charger]);

  // ---------------------------------------------------------------- rendu
  const compteur = (
    <span className="kk-money" title={`${monnaie ?? 0} ${u.monnaie}`}>
      <u.MonnaieIcon size={22} />
      {monnaie ?? 0}
    </span>
  );

  if (mode === "jeu" && grille) {
    return (
      <div className="kk-page">
        <header className="kk-jeux-top">
          <BackButton onClick={() => void abandonner()} label="Quitter la partie" />
          {compteur}
        </header>
        <main className="kk-container kk-jeux-plateau" style={{ maxWidth: 520 }}>
          <h1 className="sr-only">Relie les fruits</h1>
          <RelieLesFruits grille={grille} profil={profil} onTermine={(r) => void onTermine(r)} />
        </main>
      </div>
    );
  }

  if (mode === "briques") {
    return (
      <div className="kk-page">
        {/* Sortie unique : la fleche retour du jeu (avec confirmation). */}
        <main className="kk-container kk-jeux-plateau" style={{ maxWidth: 600 }}>
          <JeuBriques
            key={briquesRun}
            compteur={compteur}
            palierDepart={briquesDepart}
            onFini={(r) => void onFiniBriques(r)}
            onAbandon={(r) => void onAbandonBriques(r)}
            onRejouer={rejouerBriques}
            onQuitter={quitterBriques}
          />
        </main>
      </div>
    );
  }

  if (mode === "fin" && fin) {
    const def = palierDef(fin.nouveauPalier);
    return (
      <main className="kk-page kk-center">
        <div className="kk-seance-end kk-seance-end--duo">
          <Mascotte expression="bravo" taille={144} className="kk-mascotte--centre kk-seance-end__mascotte" decorative />
          <h1 className="kk-seance-end__title">Bravo&nbsp;!</h1>
          <p className="kk-seance-end__lead">Tu as relié tous les fruits.</p>
          {fin.montee && (
            <Feedback kind="success">
              <PartyPopper size={18} aria-hidden="true" /> Tu passes à une grille plus grande&nbsp;!
            </Feedback>
          )}
          {fin.descente && (
            <Feedback kind="info">On continue avec une grille plus petite, à ton rythme.</Feedback>
          )}
          <p className="kk-muted kk-jeux-fin__solde">{compteur} {u.monnaie} en poche.</p>
          <KkButton variant="accent" size="big" block icon={Home} onClick={retourAccueil}>
            Retour à la Maison des jeux
          </KkButton>
          <p className="kk-muted kk-jeux-fin__next">
            Prochaine grille&nbsp;: {def.w}×{def.h}.
          </p>
        </div>
      </main>
    );
  }

  // accueil
  const soldeInsuffisant = message === MESSAGE_SOLDE;
  const chargement = monnaie == null || parties == null || partiesB == null;
  return (
    <Page width="page" className="kk-jeux-page">
      <ScreenHeader
        onBack={onExit}
        backLabel="Retour au village"
        leading={<Mascotte expression="ballon" taille={88} />}
        title="La Maison des jeux"
        subtitle={`Choisis un jeu. Tes ${u.monnaie} se gagnent en faisant des exercices.`}
        actions={compteur}
      />
      {chargement ? (
        <div className="kk-jeux-chargement">
          <Spinner />
        </div>
      ) : (
        <>
          {message && (
            <Feedback kind="info">
              <span className="kk-mascotte-ligne">
                {soldeInsuffisant && <Mascotte expression="encourage" taille={56} decorative />}
                <span>{message}</span>
              </span>
            </Feedback>
          )}
          <CardGrid min="20rem" className="kk-jeux-grille">
            {JEUX.map((jeu) => (
              <article
                key={jeu.id}
                className="kk-jeu"
                aria-labelledby={`jeu-${jeu.id}`}
                style={{ ["--kk-jeu-teinte" as string]: jeu.type === "grille" ? "#F9E0E6" : "#E3E8FB" }}
              >
                {/* Tablette / ordinateur : grande vignette « affiche » (B3). */}
                <div className="kk-jeu__affiche" aria-hidden="true">
                  <VignetteJeu jeu={jeu} />
                </div>
                <div className="kk-jeu__corps">
                <div className="kk-jeu__entete">
                  <VignetteJeu jeu={jeu} />
                  <div className="min-w-0">
                    <h2 id={`jeu-${jeu.id}`} className="kk-jeu__titre">{jeu.titre}</h2>
                    <p className="kk-jeu__desc">{jeu.description}</p>
                  </div>
                </div>
                <p className="kk-jeu__info">
                  {jeu.type === "grille"
                    ? <>Grille du moment&nbsp;: {palierDef(progression.palier).w}×{palierDef(progression.palier).h}</>
                    : partiesJouees(partiesB ?? []) > 0
                      ? `Partie de 3 min · meilleur score : ${meilleurScore(partiesB ?? [])}`
                      : "Partie de 3 minutes. Fais des lignes !"}
                </p>
                <KkButton
                  variant="accent"
                  size="big"
                  block
                  className="gap-3"
                  onClick={() => void jouer(jeu)}
                  disabled={occupe}
                >
                  Jouer <span className="kk-jeu__prix">{PRIX_PARTIE} {u.monnaie}</span>
                </KkButton>
                </div>
              </article>
            ))}
          </CardGrid>
        </>
      )}
    </Page>
  );
}

// Vignette d'un jeu : fraise Fluent (meme famille que les autres emoji de
// l'appli) pour « Relie les fruits », petites briques dessinees avec les
// couleurs du jeu pour « Les briques » (plus d'emoji systeme different selon
// l'appareil).
function VignetteJeu({ jeu }: { jeu: JeuDef }) {
  if (jeu.type === "grille") {
    return <img className="kk-jeu__vignette" src="/img/emoji/fraise.svg" alt="" width={56} height={56} />;
  }
  const c = COULEURS_PIECES;
  const cells: Array<[number, number, string]> = [
    [0, 2, c[0]], [1, 2, c[0]], [2, 2, c[1]], [3, 2, c[1]],
    [1, 1, c[2]], [2, 1, c[2]], [2, 0, c[2]],
    [0, 1, c[3] ?? c[0]],
  ];
  return (
    <svg className="kk-jeu__vignette" viewBox="0 0 48 36" width={56} height={42} aria-hidden="true">
      {cells.map(([x, y, col], i) => (
        <rect key={i} x={x * 12 + 1} y={y * 12 + 1} width={10} height={10} rx={2.5} fill={col} />
      ))}
    </svg>
  );
}
