import { useCallback, useEffect, useRef, useState } from "react";
import type { IconComponent } from "@/lib/icon-context";
import { BookOpen, CircleCheck, Hourglass, Plus, Save } from "lucide-react";
import { Toaster, toast } from "sonner";
import { KkButton, Page, Panel, ScreenHeader, SwitchRow } from "@/components/kit";
import { Tabs, TabsItem } from "@/components/ui/tabs";
import { AvatarView } from "../domain/avatars";
import { Feedback, Spinner } from "../components/ui";
import {
  annulerLienEnfant,
  ConfirmationRequiseError,
  delierCompteEnfant,
  deleteFoyer,
  demanderLienEnfant,
  getDefiResume,
  getEcritureProductions,
  getPartiesJeu,
  getPartiesBriques,
  getJournal,
  listLiensEnAttente,
  reauthGoogle,
  ReauthRequiseError,
  reglerAutorisationMatieres,
  reglerMatieres,
  updateProfil,
  listerMaitresse,
  upsertMaitresse,
  activerMaitresse,
  supprimerMaitresse,
  getHistoriqueMaitresse,
  type DefiResume,
  type EcritureProduction,
  type MaitresseListeParent,
  type HistoriqueDictee,
} from "../lib/api";
import { DEFI_THEMES } from "../domain/calcul/defi";
import {
  calculerProgression,
  derniersTemps,
  palierDef,
  type Partie as JeuPartie,
} from "../domain/jeux/difficulte";
import {
  meilleurScore,
  partiesJouees,
  dernieresParties,
  type PartieBriques,
} from "../domain/jeux/briques/progression";
import DicteeMaitresse from "../components/DicteeMaitresse";
import { FEATURE_DICTEE_PARENT } from "../domain/featureFlags";
import { MatieresEditor } from "../components/MatieresEditor";
import { MATIERES, TOUS_DOMAINES } from "../domain/matieres";
import { messageClasse } from "./CreateProfile";

function defiThemeLabel(id: string): string {
  return DEFI_THEMES.find((t) => t.id === id)?.label ?? id;
}

// Resume des defis d'un enfant (vue parent) : rien de public, juste records et
// nombre de defis par theme. Comparaison au seul record personnel.
function DefiSummary({ profilId }: { profilId: string }) {
  const [resume, setResume] = useState<DefiResume[] | null>(null);
  useEffect(() => {
    let alive = true;
    getDefiResume(profilId)
      .then((r) => alive && setResume(r))
      .catch(() => alive && setResume([]));
    return () => {
      alive = false;
    };
  }, [profilId]);
  if (resume === null) return null;
  if (resume.length === 0) {
    return <p className="kk-muted" style={{ margin: 0 }}>Défi chrono : aucun défi joué pour l’instant.</p>;
  }
  return (
    <div>
      <h3 className="kk-parent-h3">Défi chrono</h3>
      <ul className="kk-list" style={{ margin: 0 }}>
        {resume.map((r) => (
          <li key={r.theme} style={{ padding: "6px 0", border: "none" }}>
            <strong>{defiThemeLabel(r.theme)}</strong> : record {r.record} ·{" "}
            {r.nb} défi{r.nb > 1 ? "s" : ""} joué{r.nb > 1 ? "s" : ""}
          </li>
        ))}
      </ul>
    </div>
  );
}
import {
  CLASSES,
  type Classe,
  type JournalReglage,
  type LienEnAttente,
  type Profil,
} from "../lib/types";

const RETRY_KEY = "kerskol_retry_suppr_foyer";
const SUPPR_WORD_KEY = "kerskol_suppr_foyer_mot";
const SUPPR_WORD = "SUPPRIMER";
const MATIERE_ACTIVE = "MA";

// Phrases écrites par l'enfant (N4 de « Copier et écrire »), relues par le
// parent. Lecture seule ; rien n'est jugé ici, c'est pour accompagner l'enfant.
function EcritureSummary({ profilId }: { profilId: string }) {
  const [prods, setProds] = useState<EcritureProduction[] | null>(null);
  useEffect(() => {
    let alive = true;
    getEcritureProductions(profilId)
      .then((r) => alive && setProds(r))
      .catch(() => alive && setProds([]));
    return () => {
      alive = false;
    };
  }, [profilId]);
  if (prods === null || prods.length === 0) return null;
  return (
    <div>
      <h3 className="kk-parent-h3">Phrases écrites</h3>
      <ul className="kk-list" style={{ margin: 0 }}>
        {prods.map((p, i) => (
          <li key={i} style={{ padding: "6px 0", border: "none" }}>
            « {p.texte} »
          </li>
        ))}
      </ul>
    </div>
  );
}

// Maison des jeux : palier atteint et derniers temps (lecture seule). Le temps
// est mesure discretement pendant le jeu (aucun chrono affiche cote enfant).
function JeuxSummary({ profilId }: { profilId: string }) {
  const [parties, setParties] = useState<JeuPartie[] | null>(null);
  useEffect(() => {
    let alive = true;
    getPartiesJeu(profilId, "relie-les-fruits")
      .then((r) => alive && setParties(r))
      .catch(() => alive && setParties([]));
    return () => {
      alive = false;
    };
  }, [profilId]);
  if (parties === null) return null;
  if (parties.length === 0) {
    return <p className="kk-muted" style={{ margin: 0 }}>Maison des jeux : aucune partie jouée pour l’instant.</p>;
  }
  const prog = calculerProgression(parties);
  const def = palierDef(prog.palier);
  const temps = derniersTemps(parties, prog.palier, 5);
  const reussies = parties.filter((p) => p.reussi && !p.abandon).length;
  return (
    <div>
      <h3 className="kk-parent-h3">Maison des jeux · Relie les fruits</h3>
      <p className="kk-muted" style={{ margin: 0 }}>
        Niveau actuel : grille {def.w}×{def.h} ({def.nPaires} paires) · {reussies} grille
        {reussies > 1 ? "s" : ""} réussie{reussies > 1 ? "s" : ""}.
      </p>
      {temps.length > 0 && (
        <p className="kk-muted" style={{ margin: "4px 0 0" }}>
          Derniers temps : {temps.map((t) => `${Math.round(t / 1000)} s`).join(" · ")}
        </p>
      )}
    </div>
  );
}

// Maison des jeux : « Les briques ». Meilleur score, parties jouees et dernieres
// parties (lignes · score), en lecture seule.
function BriquesSummary({ profilId }: { profilId: string }) {
  const [parties, setParties] = useState<PartieBriques[] | null>(null);
  useEffect(() => {
    let alive = true;
    getPartiesBriques(profilId, "les-briques")
      .then((r) => alive && setParties(r))
      .catch(() => alive && setParties([]));
    return () => {
      alive = false;
    };
  }, [profilId]);
  if (parties === null) return null;
  if (parties.length === 0) {
    return <p className="kk-muted" style={{ margin: 0 }}>Les briques : aucune partie jouée pour l’instant.</p>;
  }
  const jouees = partiesJouees(parties);
  const record = meilleurScore(parties);
  const recentes = dernieresParties(parties, 5);
  return (
    <div>
      <h3 className="kk-parent-h3">Maison des jeux · Les briques</h3>
      <p className="kk-muted" style={{ margin: 0 }}>
        Meilleur score : {record} · {jouees} partie{jouees > 1 ? "s" : ""} jouée{jouees > 1 ? "s" : ""}.
      </p>
      {recentes.length > 0 && (
        <p className="kk-muted" style={{ margin: "4px 0 0" }}>
          Dernières parties : {recentes.map((p) => `${p.lignes} l. (${p.score} pts)`).join(" · ")}
        </p>
      )}
    </div>
  );
}

function num(v: string): number | null {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function journalLabel(cle: string): string {
  switch (cle) {
    case "limite_jour_min":
      return "Temps par jour";
    case "limite_semaine_min":
      return "Temps par semaine";
    case "domaines_actifs":
      return "Sous-matières actives";
    case "matieres_actives":
      return "Matières actives";
    case "lecture_auto":
      return "Lecture à voix haute";
    case "mails_actives":
      return "Mails de suivi";
    case "compte_enfant":
      return "Compte Google de l’enfant";
    default:
      return cle;
  }
}

// Libelles lisibles des codes de matiere / sous-matiere (« MA » -> « Maths »).
const LIBELLE_CODE: Record<string, string> = Object.fromEntries(
  MATIERES.flatMap((m) => [[m.code, m.libelle], ...m.sousMatieres.map((d) => [d.domaine, d.libelle])]),
);

/** Valeur d'un reglage du journal, en clair pour le parent (audit final B7). */
export function fmtJournal(cle: string, v: unknown): string {
  if (v === null || v === undefined) {
    return cle === "limite_jour_min" || cle === "limite_semaine_min" ? "pas de limite" : "aucun";
  }
  if (typeof v === "boolean") return v ? "oui" : "non";
  if (Array.isArray(v)) return v.length === 0 ? "aucune" : v.map((x) => LIBELLE_CODE[String(x)] ?? String(x)).join(", ");
  if ((cle === "limite_jour_min" || cle === "limite_semaine_min") && (typeof v === "number" || /^\d+$/.test(String(v)))) {
    return `${v}\u00A0min`;
  }
  return String(v);
}

function ProfilEditor({
  profil,
  onSaved,
}: {
  profil: Profil;
  onSaved: (p: Profil) => void;
}) {
  const [classe, setClasse] = useState<Classe>(profil.classe);
  const [jourOn, setJourOn] = useState(profil.limite_jour_min != null);
  const [jour, setJour] = useState(profil.limite_jour_min?.toString() ?? "20");
  const [semaineOn, setSemaineOn] = useState(profil.limite_semaine_min != null);
  const [semaine, setSemaine] = useState(profil.limite_semaine_min?.toString() ?? "90");
  // Matieres + sous-matieres : persistees A PART (RPC regler_matieres), hors du
  // bouton « Enregistrer » (qui ne gere que classe / limites / voix).
  const [mat, setMat] = useState<string[]>(profil.matieres_actives ?? [MATIERE_ACTIVE]);
  const [dom, setDom] = useState<string[]>(profil.domaines_actifs ?? TOUS_DOMAINES);
  const [autorise, setAutorise] = useState(profil.enfant_regle_matieres !== false);
  const [matErr, setMatErr] = useState(false);
  // Lecture auto a voix haute (defaut actif si le champ est absent).
  const [lectureAuto, setLectureAuto] = useState(profil.lecture_auto !== false);
  const [state, setState] = useState<"idle" | "saving" | "ok" | "err">("idle");

  async function changeMatieres(matieres: string[], domaines: string[]) {
    const pMat = mat, pDom = dom;
    setMat(matieres); setDom(domaines); setMatErr(false);
    try {
      await reglerMatieres(profil.id, matieres, domaines);
      onSaved({ ...profil, matieres_actives: matieres, domaines_actifs: domaines });
    } catch (e) {
      console.error("reglerMatieres a echoue", e);
      setMat(pMat); setDom(pDom); setMatErr(true);
    }
  }
  async function changeAutorisation(next: boolean) {
    const prev = autorise;
    setAutorise(next);
    try {
      await reglerAutorisationMatieres(profil.id, next);
      onSaved({ ...profil, enfant_regle_matieres: next });
    } catch (e) {
      console.error("reglerAutorisationMatieres a echoue", e);
      setAutorise(prev);
    }
  }

  // Valeur effective : null si l'interrupteur est off (retrait de la limite).
  const nextJour = jourOn ? num(jour) : null;
  const nextSemaine = semaineOn ? num(semaine) : null;
  const dirty =
    classe !== profil.classe ||
    nextJour !== profil.limite_jour_min ||
    nextSemaine !== profil.limite_semaine_min ||
    lectureAuto !== (profil.lecture_auto !== false);

  async function save() {
    setState("saving");
    try {
      // null <-> valeur et changement de classe : journalises par le trigger.
      const patch = {
        classe, limite_jour_min: nextJour, limite_semaine_min: nextSemaine,
        lecture_auto: lectureAuto,
      };
      await updateProfil(profil.id, patch);
      onSaved({ ...profil, ...patch });
      setState("ok");
      toast.success(`Réglages de ${profil.surnom} enregistrés. Le changement est journalisé.`);
    } catch (e) {
      console.error("updateProfil a echoue", e);
      setState("err");
      toast.error("Échec de l’enregistrement. Réessaie.");
    }
  }

  return (
    <div className="kk-parent-editor">
      <Panel
        title="Matières et sous-matières"
        description={`Active ou désactive ce que ${profil.surnom} travaille. Au moins une sous-matière doit rester active. Enregistré tout de suite.`}
      >
        <MatieresEditor matieresActives={mat} domainesActifs={dom} classe={classe} onChange={changeMatieres} compact />
        {matErr && (
          <p className="kk-muted" role="alert">Échec de l’enregistrement des matières. Réessaie.</p>
        )}
        <SwitchRow
          label={`Laisser ${profil.surnom} choisir ses matières`}
          checked={autorise}
          onToggle={() => void changeAutorisation(!autorise)}
          description={
            autorise
              ? `${profil.surnom} peut régler ses matières depuis son écran. Vos réglages partagent le même profil.`
              : `La section « Mes matières » est masquée chez ${profil.surnom} : seuls vos réglages comptent.`
          }
        />
      </Panel>

      <Panel title="Classe, temps d’écran et voix" description="Ces réglages s’enregistrent avec le bouton « Enregistrer ».">
        <label className="kk-field kk-parent-field">
          <span>Classe</span>
          <select className="kk-select" value={classe} onChange={(e) => setClasse(e.target.value as Classe)}>
            {CLASSES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          {messageClasse(classe) && (
            <p className="kk-muted kk-parent-hint">{messageClasse(classe)}</p>
          )}
        </label>

        <div className="kk-parent-group">
          <h3 className="kk-parent-h3">Temps d’écran</h3>
          <SwitchRow label="Limiter le temps par jour" checked={jourOn} onToggle={() => setJourOn((v) => !v)} />
          {jourOn && (
            <label className="kk-parent-minutes-row">
              <input className="kk-input kk-parent-minutes" type="number" min={1} inputMode="numeric" value={jour}
                onChange={(e) => setJour(e.target.value)} aria-label="Minutes par jour" />
              <span className="kk-parent-minutes-unit" aria-hidden="true">minutes par jour</span>
            </label>
          )}
          <SwitchRow label="Limiter le temps par semaine" checked={semaineOn} onToggle={() => setSemaineOn((v) => !v)} />
          {semaineOn && (
            <label className="kk-parent-minutes-row">
              <input className="kk-input kk-parent-minutes" type="number" min={1} inputMode="numeric" value={semaine}
                onChange={(e) => setSemaine(e.target.value)} aria-label="Minutes par semaine" />
              <span className="kk-parent-minutes-unit" aria-hidden="true">minutes par semaine</span>
            </label>
          )}
        </div>

        <div className="kk-parent-group">
          <h3 className="kk-parent-h3">Voix</h3>
          <SwitchRow
            label="Lire les consignes et dictées à voix haute"
            checked={lectureAuto}
            onToggle={() => setLectureAuto((v) => !v)}
            description="Le bouton haut-parleur reste disponible même si la lecture automatique est désactivée."
          />
        </div>

        {state === "err" && <Feedback kind="error">Échec de l’enregistrement. Réessaie.</Feedback>}

        {/* Barre collante : « Enregistrer » reste visible tant qu'il y a des
            changements, au lieu d'etre perdu au milieu de la page. */}
        <div className="kk-parent-savebar" data-dirty={dirty || undefined}>
          <span className="kk-parent-savebar__etat" aria-live="polite">
            {state === "saving"
              ? "Enregistrement…"
              : dirty
                ? "Modifications non enregistrées"
                : state === "ok"
                  ? "Réglages enregistrés"
                  : "Aucune modification"}
          </span>
          <KkButton
            variant="accent"
            icon={Save}
            disabled={!dirty || state === "saving"}
            loading={state === "saving"}
            onClick={() => void save()}
          >
            Enregistrer
          </KkButton>
        </div>
      </Panel>
    </div>
  );
}

// Rattachement du compte Google de l'enfant a son profil (etat + actions).
function LinkAccount({
  profil,
  lien,
  onProfilChange,
  onReload,
}: {
  profil: Profil;
  lien: LienEnAttente | undefined;
  onProfilChange: (p: Profil) => void;
  onReload: () => Promise<void>;
}) {
  const relie = profil.user_id != null;
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  async function relier() {
    const value = email.trim();
    if (!value) return;
    setBusy(true);
    setMsg(null);
    try {
      const nouveauCode = await demanderLienEnfant(profil.id, value);
      setEmail("");
      setCode(nouveauCode);
      setMsg(null);
      await onReload();
    } catch (e) {
      setMsg({ kind: "error", text: e instanceof Error ? e.message : "Une erreur est survenue." });
    } finally {
      setBusy(false);
    }
  }

  async function annuler() {
    if (!lien) return;
    setBusy(true);
    setMsg(null);
    setCode(null);
    try {
      await annulerLienEnfant(lien.id);
      await onReload();
    } catch {
      setMsg({ kind: "error", text: "L’annulation a échoué. Réessaie." });
    } finally {
      setBusy(false);
    }
  }

  async function delier() {
    setBusy(true);
    setMsg(null);
    try {
      await delierCompteEnfant(profil.id);
      onProfilChange({ ...profil, user_id: null });
    } catch (e) {
      setMsg({ kind: "error", text: e instanceof Error ? e.message : "Le déliement a échoué." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="kk-stack kk-parent-link">
      {relie ? (
        <div className="kk-row" style={{ alignItems: "center", gap: 12 }}>
          <span className="kk-muted kk-parent-etat">
            <CircleCheck aria-hidden="true" /> Compte relié : l’enfant se connecte avec son propre compte.
          </span>
          <KkButton variant="quiet" disabled={busy} loading={busy} onClick={() => void delier()}>
            Délier
          </KkButton>
        </div>
      ) : lien ? (
        <div className="kk-row" style={{ alignItems: "center", gap: 12 }}>
          <span className="kk-muted kk-parent-etat">
            <Hourglass aria-hidden="true" /> En attente : <strong>{lien.email}</strong> · expire le{" "}
            {new Date(lien.expire_le).toLocaleDateString("fr-FR")}
          </span>
          <KkButton variant="quiet" disabled={busy} loading={busy} onClick={() => void annuler()}>
            Annuler
          </KkButton>
        </div>
      ) : (
        <div className="kk-row" style={{ gap: 8, flexWrap: "wrap" }}>
          <input
            className="kk-input"
            type="email"
            inputMode="email"
            autoComplete="off"
            placeholder="adresse Google de l’enfant"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-label={`Adresse Google pour ${profil.surnom}`}
            style={{ flex: 1, minWidth: 200 }}
          />
          <KkButton variant="accent" disabled={busy || !email.trim()} loading={busy} onClick={() => void relier()}>
            Relier un compte Google
          </KkButton>
        </div>
      )}
      {code && (
        <Feedback kind="success">
          Lien créé. Donne ce code à l’enfant pour qu’il relie son compte à sa
          prochaine connexion (valable 7 jours)&nbsp;:
          <span
            style={{
              display: "block",
              fontSize: "2rem",
              fontWeight: 700,
              letterSpacing: "0.4rem",
              marginTop: 8,
            }}
          >
            {code}
          </span>
        </Feedback>
      )}
      {msg && <Feedback kind={msg.kind}>{msg.text}</Feedback>}
    </div>
  );
}

// --------------------------------------------------------------------------
// « Les mots de la maitresse » (phase 6). Le PARENT saisit des listes de mots a
// apprendre et/ou des textes de dictee donnes par la maitresse ; elles
// deviennent des exercices pour l'enfant. CRUD + activation + apercu. Les
// garde-fous sont verifies cote serveur (migration 0046) ; on en affiche un
// rappel clair et on remonte les erreurs serveur telles quelles.
const MAITRESSE_MAX_ACTIVES = 10;

function parseMots(raw: string): string[] {
  return raw
    .split(/[\s,;]+/)
    .map((m) => m.trim())
    .filter((m) => m.length > 0);
}

function MaitresseManager({ foyerId }: { foyerId: string }) {
  const [listes, setListes] = useState<MaitresseListeParent[] | null>(null);
  const [edition, setEdition] = useState<string | "new" | null>(null); // id en cours, "new", ou null
  const [titre, setTitre] = useState("");
  const [motsRaw, setMotsRaw] = useState("");
  const [texte, setTexte] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const reload = useCallback(() => {
    listerMaitresse(foyerId).then(setListes).catch(() => setListes([]));
  }, [foyerId]);
  useEffect(() => { reload(); }, [reload]);

  const mots = parseMots(motsRaw);
  const nbActives = (listes ?? []).filter((l) => l.active).length;

  // Validation cliente (rappel ; le serveur reste la source de verite).
  function valider(): string | null {
    const t = titre.trim();
    if (t.length < 1 || t.length > 60) return "Le titre doit faire entre 1 et 60 caractères.";
    if (/[<>]/.test(t) || /[<>]/.test(texte)) return "Les caractères < et > ne sont pas autorisés.";
    if (mots.length > 0 && mots.length < 3) return "Mets au moins 3 mots (ou laisse vide et mets un texte).";
    if (mots.length > 20) return "Au plus 20 mots par liste.";
    if (mots.some((m) => m.length > 30)) return "Un mot est trop long (30 lettres maximum).";
    if (mots.some((m) => /[<>]/.test(m))) return "Les caractères < et > ne sont pas autorisés.";
    if (texte.length > 600) return "Le texte est trop long (600 caractères maximum).";
    if (mots.length < 3 && texte.trim() === "") return "Mets au moins 3 mots ou un texte de dictée.";
    return null;
  }

  function startNew() {
    setEdition("new"); setTitre(""); setMotsRaw(""); setTexte(""); setErr(null);
  }
  function startEdit(l: MaitresseListeParent) {
    setEdition(l.id); setTitre(l.titre); setMotsRaw(l.mots.join(" ")); setTexte(l.texte ?? ""); setErr(null);
  }
  function cancel() { setEdition(null); setErr(null); }

  async function save() {
    const probleme = valider();
    if (probleme) { setErr(probleme); return; }
    setBusy(true); setErr(null);
    try {
      await upsertMaitresse(
        edition === "new" ? null : edition,
        foyerId, titre.trim(), mots, texte.trim() === "" ? null : texte.trim(),
      );
      setEdition(null);
      reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "L'enregistrement a échoué.");
    } finally {
      setBusy(false);
    }
  }

  async function toggle(l: MaitresseListeParent) {
    if (!l.active && nbActives >= MAITRESSE_MAX_ACTIVES) {
      setErr(`Au plus ${MAITRESSE_MAX_ACTIVES} listes actives à la fois.`);
      return;
    }
    try { await activerMaitresse(l.id, !l.active); reload(); }
    catch (e) { setErr(e instanceof Error ? e.message : "Le changement a échoué."); }
  }

  async function remove(l: MaitresseListeParent) {
    if (!confirm(`Supprimer la liste « ${l.titre} » ?`)) return;
    try { await supprimerMaitresse(l.id); reload(); }
    catch (e) { setErr(e instanceof Error ? e.message : "La suppression a échoué."); }
  }

  return (
    <div className="kk-card kk-stack kk-parent-card">
      <h2 className="kk-panel-title">Les mots de la maîtresse</h2>
      <p className="kk-muted" style={{ margin: 0 }}>
        Ajoute les listes de mots à apprendre et les textes de dictée donnés par la
        maîtresse. Ils deviennent des exercices pour l'enfant quand la liste est
        active. Au moins 3 mots, ou un texte. Au plus {MAITRESSE_MAX_ACTIVES} listes actives.
      </p>

      {listes === null ? (
        <Spinner />
      ) : listes.length === 0 ? (
        <p className="kk-muted">Aucune liste pour l'instant.</p>
      ) : (
        <ul className="kk-list">
          {listes.map((l) => (
            <li key={l.id} style={{ padding: "8px 0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <div>
                  <strong>{l.titre}</strong>{" "}
                  <span className="kk-muted">
                    {l.mots.length > 0 ? `${l.mots.length} mot${l.mots.length > 1 ? "s" : ""}` : ""}
                    {l.mots.length > 0 && l.texte ? " · " : ""}
                    {l.texte ? "texte de dictée" : ""}
                  </span>
                </div>
                <div className="kk-row" style={{ gap: 6, flexWrap: "wrap" }}>
                  <label className="kk-switch-row" style={{ margin: 0 }}>
                    <input type="checkbox" checked={l.active} onChange={() => void toggle(l)} />
                    <span>{l.active ? "Active" : "Inactive"}</span>
                  </label>
                  <KkButton variant="quiet" onClick={() => startEdit(l)}>Modifier</KkButton>
                  <KkButton variant="quiet" onClick={() => void remove(l)}>Supprimer</KkButton>
                </div>
              </div>
              {/* Apercu : mots et debut du texte. */}
              {(l.mots.length > 0 || l.texte) && (
                <p className="kk-muted" style={{ margin: "4px 0 0", fontSize: "0.85rem" }}>
                  {l.mots.length > 0 && <>Mots : {l.mots.join(", ")}. </>}
                  {l.texte && <>Texte : {l.texte.length > 120 ? l.texte.slice(0, 120) + "…" : l.texte}</>}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      {edition === null ? (
        <KkButton variant="accent" icon={Plus} className="self-start" onClick={startNew}>Ajouter une liste</KkButton>
      ) : (
        <div className="kk-stack" style={{ borderTop: "1px solid var(--kk-border, #ddd)", paddingTop: 12 }}>
          <h3 style={{ margin: 0 }}>{edition === "new" ? "Nouvelle liste" : "Modifier la liste"}</h3>
          <label className="kk-field">
            <span>Titre</span>
            <input className="kk-input" value={titre} maxLength={60} onChange={(e) => setTitre(e.target.value)}
              placeholder="Mots de la semaine" />
          </label>
          <label className="kk-field">
            <span>Mots à apprendre (séparés par des espaces ou des virgules)</span>
            <textarea className="kk-input" rows={3} value={motsRaw} onChange={(e) => setMotsRaw(e.target.value)}
              placeholder="maison toujours jardin beaucoup poisson" spellCheck={false} />
            <span className="kk-muted" style={{ fontSize: "0.8rem" }}>{mots.length} mot{mots.length > 1 ? "s" : ""}</span>
          </label>
          <label className="kk-field">
            <span>Texte de dictée (optionnel)</span>
            <textarea className="kk-input" rows={4} value={texte} maxLength={600} onChange={(e) => setTexte(e.target.value)}
              placeholder="Le chat de la maison dort toujours dans le jardin." spellCheck={false} />
            <span className="kk-muted" style={{ fontSize: "0.8rem" }}>{texte.length} / 600</span>
          </label>

          {/* Apercu avant activation. */}
          {(mots.length > 0 || texte.trim() !== "") && (
            <div className="kk-support" style={{ padding: 10 }}>
              <strong>Aperçu</strong>
              {mots.length > 0 && <p style={{ margin: "4px 0" }}>Mots : {mots.join(", ")}.</p>}
              {texte.trim() !== "" && <p style={{ margin: "4px 0" }}>Texte : {texte.trim()}</p>}
            </div>
          )}

          {err && <Feedback kind="error">{err}</Feedback>}
          <div className="kk-row" style={{ gap: 8 }}>
            <KkButton variant="accent" disabled={busy} loading={busy} onClick={() => void save()}>
              Enregistrer
            </KkButton>
            <KkButton variant="quiet" disabled={busy} onClick={cancel}>Annuler</KkButton>
          </div>
          <p className="kk-muted" style={{ fontSize: "0.8rem", margin: 0 }}>
            La liste est créée inactive : vérifie l'aperçu, puis active-la pour qu'elle apparaisse dans les exercices.
          </p>
        </div>
      )}
      {edition === null && err && <Feedback kind="error">{err}</Feedback>}
    </div>
  );
}

// « Dictée avec papa ou maman » (espace parent). Le parent choisit un enfant,
// lance une dictée (il lit, l'enfant écrit sur l'écran ou sur le cahier) et
// consulte l'historique (date, score, mots ratés). Le composant <DicteeMaitresse>
// est partagé avec l'écran enfant.
function MaitresseDicteeParent({ profils }: { profils: Profil[] }) {
  const [profilId, setProfilId] = useState(profils[0]?.id ?? "");
  const [enCours, setEnCours] = useState(false);
  const [hist, setHist] = useState<HistoriqueDictee[] | null>(null);

  const reload = useCallback(() => {
    if (!profilId) { setHist([]); return; }
    getHistoriqueMaitresse(profilId).then(setHist).catch(() => setHist([]));
  }, [profilId]);
  useEffect(() => { reload(); }, [reload]);

  const profil = profils.find((p) => p.id === profilId) ?? null;

  if (enCours && profil) {
    return <DicteeMaitresse profil={profil} onExit={() => { setEnCours(false); reload(); }} />;
  }

  return (
    <div className="kk-card kk-stack kk-parent-card">
      <h2 className="kk-panel-title">Dictée avec papa ou maman</h2>
      <p className="kk-muted" style={{ margin: 0 }}>
        Lis les mots d'une liste active à voix haute : l'enfant les écrit sur l'écran, ou
        sur son cahier (tu coches juste / à revoir). À la fin, la correction est automatique
        et les mots ratés reviennent en priorité.
      </p>

      {profils.length > 1 && (
        <label className="kk-field">
          <span>Pour quel enfant ?</span>
          <select className="kk-input" value={profilId} onChange={(e) => setProfilId(e.target.value)}>
            {profils.map((p) => <option key={p.id} value={p.id}>{p.surnom}</option>)}
          </select>
        </label>
      )}

      <KkButton variant="accent" className="self-start" disabled={!profil} onClick={() => setEnCours(true)}>
        Lancer une dictée
      </KkButton>

      <h3 className="kk-parent-h3">Historique des dictées</h3>
      {hist === null ? (
        <Spinner />
      ) : hist.length === 0 ? (
        <p className="kk-muted" style={{ margin: 0 }}>Aucune dictée pour l'instant.</p>
      ) : (
        <ul className="kk-list">
          {hist.map((h) => (
            <li key={h.id} style={{ padding: "8px 0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                <strong>
                  {new Date(h.cree_le).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" })}
                  {" · "}{h.mode === "voix" ? "sur l'écran" : "sur papier"}
                </strong>
                <span className="kk-muted">{h.score_juste} / {h.score_total}{" "}
                  — <em>{h.titre}</em>
                </span>
              </div>
              {h.rates.length > 0 && (
                <p className="kk-muted" style={{ margin: "2px 0 0", fontSize: "0.85rem" }}>
                  Mots ratés : {h.rates.join(", ")}.
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ParentSpace({
  foyerId,
  profils,
  onProfilChange,
  onAddChild,
  onExit,
  onBiblio,
  onFoyerDeleted,
}: {
  foyerId: string;
  profils: Profil[];
  onProfilChange: (p: Profil) => void;
  onAddChild: () => void;
  onExit: () => void;
  onBiblio: () => void;
  onFoyerDeleted: () => void;
}) {
  const [journal, setJournal] = useState<JournalReglage[] | null>(null);
  const [onglet, setOnglet] = useState(0);
  const avatarIcones = useRef(new Map<string, IconComponent>());
  const [liens, setLiens] = useState<LienEnAttente[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [reauthNeeded, setReauthNeeded] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [motSuppr, setMotSuppr] = useState("");

  const reloadLiens = useCallback(
    () =>
      listLiensEnAttente(foyerId)
        .then(setLiens)
        .catch(() => setLiens([])),
    [foyerId]
  );

  useEffect(() => {
    getJournal(foyerId)
      .then(setJournal)
      .catch(() => setJournal([]));
    void reloadLiens();
  }, [foyerId, reloadLiens]);

  // Reprise apres reconnexion Google (le flux supprimer_foyer avait exige une
  // reauthentification recente) : on retente automatiquement une fois.
  useEffect(() => {
    let flag = false;
    try {
      flag = sessionStorage.getItem(RETRY_KEY) === foyerId;
    } catch {
      /* ignore */
    }
    if (flag) {
      let mot = "";
      try {
        sessionStorage.removeItem(RETRY_KEY);
        mot = sessionStorage.getItem(SUPPR_WORD_KEY) ?? "";
        sessionStorage.removeItem(SUPPR_WORD_KEY);
      } catch {
        /* ignore */
      }
      // On revient de Google : on avait deja confirme le mot « SUPPRIMER ».
      setConfirming(true);
      setMotSuppr(mot);
      void runDelete(mot);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foyerId]);

  async function runDelete(mot: string = motSuppr) {
    setDeleting(true);
    setReauthNeeded(false);
    try {
      await deleteFoyer(foyerId, mot);
      onFoyerDeleted();
    } catch (e) {
      setDeleting(false);
      if (e instanceof ReauthRequiseError) {
        setReauthNeeded(true);
      } else if (e instanceof ConfirmationRequiseError) {
        alert(`Tape le mot ${SUPPR_WORD} pour confirmer la suppression.`);
      } else {
        console.error("supprimer_foyer a echoue", e);
        alert("La suppression a échoué. Réessaie plus tard.");
      }
    }
  }

  async function reauthThenDelete() {
    try {
      sessionStorage.setItem(RETRY_KEY, foyerId);
      sessionStorage.setItem(SUPPR_WORD_KEY, motSuppr);
    } catch {
      /* ignore */
    }
    await reauthGoogle(); // redirige vers Google ; au retour, retry automatique
  }

  const profilName = (id: string | null) =>
    id ? profils.find((p) => p.id === id)?.surnom ?? "profil" : "foyer";

  const actif = profils[Math.min(onglet, Math.max(0, profils.length - 1))];

  // Onglets enfants (audit final B7) : avatar + prenom. Composant d'icone
  // memorise par profil (un nouveau composant a chaque rendu remonterait
  // l'avatar).
  const avatarIcone = (p: Profil): IconComponent => {
    const cle = `${p.id}:${JSON.stringify(p.avatar ?? null)}`;
    let c = avatarIcones.current.get(cle);
    if (!c) {
      const avatar = p.avatar;
      c = function AvatarOnglet() {
        return (
          <span className="kk-parent-tab-avatar" aria-hidden="true">
            <AvatarView avatar={avatar} size={28} />
          </span>
        );
      };
      avatarIcones.current.set(cle, c);
    }
    return c;
  };

  return (
    <Page zone="parent" width="wide" className="kk-parent">
      <Toaster position="top-center" richColors closeButton toastOptions={{ className: "kk-toast" }} />
      <ScreenHeader
        onBack={onExit}
        backLabel="Retour à « Qui joue ? »"
        title="Espace parent"
        subtitle="Réglages de chaque enfant, suivi de ses activités et réglages du foyer."
        actions={
          <div className="kk-parent-actions">
            <KkButton variant="secondary" icon={BookOpen} onClick={onBiblio}>
              Bibliothèque
            </KkButton>
            <KkButton variant="accent" icon={Plus} onClick={onAddChild}>
              Ajouter un enfant
            </KkButton>
          </div>
        }
      />

      {profils.length > 1 && (
        <div className="kk-parent-tabs">
          <Tabs selectedIndex={onglet} onSelect={setOnglet} idPrefix="kk-enfant" aria-label="Enfants">
            {profils.map((p, i) => (
              <TabsItem key={p.id} index={i} label={p.surnom} icon={avatarIcone(p)} />
            ))}
          </Tabs>
        </div>
      )}

      {/* Tous les enfants restent montes (seul l'actif est visible) : passer
          d'un onglet a l'autre ne perd pas un reglage en cours de saisie. */}
      {profils.map((p, i) => (
        <section
          key={p.id}
          id={`kk-enfant-panel-${i}`}
          role={profils.length > 1 ? "tabpanel" : undefined}
          aria-labelledby={profils.length > 1 ? `kk-enfant-tab-${i}` : undefined}
          aria-label={profils.length > 1 ? undefined : p.surnom}
          hidden={p !== actif}
          className="kk-parent-enfant"
        >
          <div className="kk-parent-enfant__head">
            <AvatarView avatar={p.avatar} size={56} />
            <h2 className="kk-parent-enfant__nom">{p.surnom}</h2>
            <span className="kk-parent-enfant__classe">{p.classe}</span>
          </div>
          <div className="kk-parent-enfant__grid">
            <ProfilEditor profil={p} onSaved={onProfilChange} />
            <div className="kk-parent-enfant__aside">
              <Panel title="Compte Google de l’enfant">
                <LinkAccount
                  profil={p}
                  lien={liens.find((l) => l.profil_id === p.id)}
                  onProfilChange={onProfilChange}
                  onReload={reloadLiens}
                />
              </Panel>
              <Panel title="Activités" description="Lecture seule : pour accompagner, rien n’est jugé ici.">
                <DefiSummary profilId={p.id} />
                <JeuxSummary profilId={p.id} />
                <BriquesSummary profilId={p.id} />
                <EcritureSummary profilId={p.id} />
              </Panel>
            </div>
          </div>
        </section>
      ))}

      <h2 className="kk-parent-foyer-titre">Le foyer</h2>
      <div className="kk-parent-foyer">
        <MaitresseManager foyerId={foyerId} />

        {FEATURE_DICTEE_PARENT && profils.length > 0 && <MaitresseDicteeParent profils={profils} />}

        <Panel title="Journal des réglages">
          {journal === null ? (
            <Spinner />
          ) : journal.length === 0 ? (
            <p className="kk-muted">Aucun changement de réglage pour l’instant.</p>
          ) : (
            <ul className="kk-list">
              {journal.map((j) => (
                <li key={j.id}>
                  <strong>{journalLabel(j.cle)}</strong> · {profilName(j.profil_id)}
                  <br />
                  <span className="kk-muted">
                    {fmtJournal(j.cle, j.ancienne)} → {fmtJournal(j.cle, j.nouvelle)} · {new Date(j.cree_le).toLocaleString("fr-FR")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Zone sensible" className="kk-parent-danger">
          <p className="kk-muted">
            La suppression du foyer efface définitivement tous les profils, leur
            progression et leur monnaie. Action irréversible.
          </p>
          {reauthNeeded && (
            <Feedback kind="error">
              Pour ta sécurité, reconnecte-toi pour confirmer la suppression.
            </Feedback>
          )}
          {!confirming ? (
            <button className="kk-btn kk-btn--danger" onClick={() => setConfirming(true)}>
              Supprimer le foyer
            </button>
          ) : (
            <div className="kk-stack">
              <label className="kk-field">
                <span>
                  Pour confirmer, tape le mot <strong>{SUPPR_WORD}</strong>
                </span>
                <input
                  className="kk-input"
                  value={motSuppr}
                  disabled={deleting}
                  autoComplete="off"
                  spellCheck={false}
                  aria-label={`Taper ${SUPPR_WORD} pour confirmer`}
                  onChange={(e) => setMotSuppr(e.target.value)}
                />
              </label>
              <div className="kk-row">
                <KkButton
                  variant="danger"
                  disabled={deleting || motSuppr !== SUPPR_WORD}
                  loading={deleting}
                  onClick={() => (reauthNeeded ? void reauthThenDelete() : void runDelete())}
                >
                  {deleting ? "Suppression…" : reauthNeeded ? "Se reconnecter et supprimer" : "Confirmer la suppression"}
                </KkButton>
                <KkButton
                  variant="quiet"
                  onClick={() => { setConfirming(false); setReauthNeeded(false); setMotSuppr(""); }}
                >
                  Annuler
                </KkButton>
              </div>
            </div>
          )}
        </Panel>
      </div>
    </Page>
  );
}
