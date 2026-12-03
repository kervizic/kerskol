import { useEffect, useState } from "react";
import { AVATAR_COLORS } from "../domain/avatars";
import {
  randomOptions,
  STYLE_KEYS,
  type AvatarOptions,
  type StyleKey,
} from "../domain/avatarConfig";
import { AvatarEditor } from "../components/AvatarEditor";
import { UNIVERS_LIST } from "../domain/univers";
import { Feedback } from "../components/ui";
import { Mascotte } from "../components/Mascotte";
import { KkButton, Page, Panel, ScreenHeader, SwitchRow } from "@/components/kit";
import { Check, Lock } from "lucide-react";
import { createProfil } from "../lib/api";
import { clearDraft, loadDraft, saveDraft } from "../lib/session";
import { CLASSES, CLASSE_DISPONIBLE, classeDisponible, type Classe, type Matiere, type Profil, type UniversId } from "../lib/types";

type Step = "parent" | "handover" | "child";

// Seule la matiere « Calcul » (MA) est active pour l'instant.
const MATIERE_ACTIVE = "MA";

export function messageClasse(classe: Classe): string | null {
  if (classeDisponible(classe)) return null;
  return `Programme de ${classe} bientôt disponible : en attendant, ton enfant s’entraîne sur le calcul de ${CLASSE_DISPONIBLE}.`;
}

interface Draft {
  step: Step;
  surnom: string;
  classe: Classe;
  jourOn: boolean;
  jour: string;
  semaineOn: boolean;
  semaine: string;
  style: StyleKey;
  options: AvatarOptions;
  couleur: string;
  univers: UniversId;
}

function posInt(v: string): number | null {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function CreateProfile({
  foyerId,
  matieres,
  onDone,
  onCancel,
}: {
  foyerId: string;
  matieres: Matiere[];
  onDone: (p: Profil) => void;
  onCancel?: () => void;
}) {
  const d = loadDraft<Draft>();
  const [step, setStep] = useState<Step>(d?.step ?? "parent");
  const [surnom, setSurnom] = useState(d?.surnom ?? "");
  const [classe, setClasse] = useState<Classe>(d?.classe ?? "CE2");
  // Par defaut : AUCUNE limite (null). L'interrupteur revele le champ minutes.
  const [jourOn, setJourOn] = useState(d?.jourOn ?? false);
  const [jour, setJour] = useState(d?.jour ?? "20");
  const [semaineOn, setSemaineOn] = useState(d?.semaineOn ?? false);
  const [semaine, setSemaine] = useState(d?.semaine ?? "90");
  const [style, setStyle] = useState<StyleKey>(d?.style ?? STYLE_KEYS[0]);
  const [options, setOptions] = useState<AvatarOptions>(d?.options ?? randomOptions(d?.style ?? STYLE_KEYS[0]));
  const [couleur, setCouleur] = useState(d?.couleur ?? AVATAR_COLORS[0]);
  const [univers, setUnivers] = useState<UniversId>(d?.univers ?? "village_breton");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Matieres actives : le calcul (MA) est toujours actif ; le francais (FR) est
  // optionnel (conjugaison). Les autres matieres restent « bientot ».
  const [matActives, setMatActives] = useState<string[]>([MATIERE_ACTIVE]);
  const toggleMatiere = (code: string) =>
    setMatActives((cur) => (cur.includes(code) ? cur.filter((c) => c !== code) : [...cur, code]));

  const surnomOk = surnom.trim().length >= 1 && surnom.trim().length <= 30;

  // Sauvegarde du brouillon a chaque changement (restaure apres rechargement).
  useEffect(() => {
    saveDraft({ step, surnom, classe, jourOn, jour, semaineOn, semaine, style, options, couleur, univers } satisfies Draft);
  }, [step, surnom, classe, jourOn, jour, semaineOn, semaine, style, options, couleur, univers]);

  async function finish() {
    setSaving(true);
    setError(null);
    try {
      const p = await createProfil({
        foyer_id: foyerId,
        surnom: surnom.trim(),
        avatar: { style, options, couleur },
        univers,
        classe,
        matieres_actives: matActives.includes(MATIERE_ACTIVE) ? matActives : [MATIERE_ACTIVE, ...matActives],
        limite_jour_min: jourOn ? posInt(jour) : null,
        limite_semaine_min: semaineOn ? posInt(semaine) : null,
      });
      clearDraft(); // succes : le brouillon n'a plus lieu d'etre
      onDone(p);
    } catch (e) {
      console.error("createProfil a echoue", e);
      setError("La création a échoué. Réessaie dans un instant.");
      setSaving(false);
    }
  }

  function cancel() {
    clearDraft();
    onCancel?.();
  }

  if (step === "parent") {
    return (
      <Page zone="parent" width="reading">
        <ScreenHeader
          onBack={onCancel ? cancel : undefined}
          backLabel="Annuler la création du profil"
          title="Nouveau profil"
          subtitle="Côté parent : les réglages de suivi. Ensuite, ton enfant choisira son personnage."
        />
        <ol className="kk-profil-etapes" aria-label="Étapes">
          <li aria-current="step">1. Réglages du parent</li>
          <li>2. Personnage de l’enfant</li>
        </ol>
          <Panel>
            <label className="kk-field">
              <span>Surnom de l’enfant</span>
              <input
                className="kk-input"
                value={surnom}
                maxLength={30}
                onChange={(e) => setSurnom(e.target.value)}
                placeholder="Ex. Lou"
                autoFocus
              />
              <small className="kk-muted">{surnom.trim().length}/30</small>
            </label>

            <div className="kk-field">
              <span>Matières</span>
              <div className="kk-chips kk-profil-matieres">
                <button className="kk-chip" aria-pressed="true" disabled>
                  <Lock aria-hidden="true" /> Calcul
                </button>
                {matieres
                  .filter((m) => m.code !== MATIERE_ACTIVE)
                  .map((m) => {
                    const dispo = m.code === "FR"; // conjugaison disponible
                    const actif = matActives.includes(m.code);
                    return (
                      <button
                        key={m.code}
                        type="button"
                        className={`kk-chip${actif ? " kk-chip--active" : ""}`}
                        aria-pressed={actif}
                        disabled={!dispo}
                        onClick={dispo ? () => toggleMatiere(m.code) : undefined}
                      >
                        {actif && <Check aria-hidden="true" />}
                        {m.libelle.replace(/^.*- /, "")}
                        {!dispo && <small>bientôt</small>}
                      </button>
                    );
                  })}
              </div>
            </div>

            <label className="kk-field">
              <span>Classe</span>
              <select className="kk-select" value={classe} onChange={(e) => setClasse(e.target.value as Classe)}>
                {CLASSES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              {messageClasse(classe) && (
                <p className="kk-muted kk-parent-hint">
                  {messageClasse(classe)}
                </p>
              )}
            </label>

            <div className="kk-field">
              <span>Temps d’écran</span>
              <p className="kk-muted kk-parent-hint" style={{ marginBottom: 8 }}>
                Par défaut, aucune limite. Tu peux en fixer une (modifiable à tout
                moment dans l’espace parent).
              </p>
              <SwitchRow label="Limiter le temps par jour" checked={jourOn} onToggle={() => setJourOn((v) => !v)} />
              {jourOn && (
                <input
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={jour}
                  onChange={(e) => setJour(e.target.value)}
                  aria-label="Minutes par jour"
                  placeholder="minutes par jour"
                  className="kk-input kk-parent-minutes"
                />
              )}
              <SwitchRow label="Limiter le temps par semaine" checked={semaineOn} onToggle={() => setSemaineOn((v) => !v)} />
              {semaineOn && (
                <input
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={semaine}
                  onChange={(e) => setSemaine(e.target.value)}
                  aria-label="Minutes par semaine"
                  placeholder="minutes par semaine"
                  className="kk-input kk-parent-minutes"
                />
              )}
            </div>

            <div className="kk-row">
              <KkButton variant="accent" disabled={!surnomOk} onClick={() => setStep("handover")}>
                Continuer
              </KkButton>
              {onCancel && (
                <KkButton variant="quiet" onClick={cancel}>
                  Annuler
                </KkButton>
              )}
            </div>
            {!surnomOk && <p className="kk-muted kk-parent-hint">Indique un surnom pour continuer.</p>}
          </Panel>
      </Page>
    );
  }

  if (step === "handover") {
    return (
      <main className="kk-page kk-center">
        <div className="kk-seance-end">
          <Mascotte expression="coucou" taille={144} className="kk-mascotte--centre kk-seance-end__mascotte" decorative />
          <h1 className="kk-seance-end__title">Tends la tablette à ton enfant</h1>
          <p className="kk-seance-end__lead">
            À toi de jouer ! Choisis ton personnage et ton univers.
          </p>
          <KkButton variant="accent" size="big" block onClick={() => setStep("child")}>
            C’est moi !
          </KkButton>
          <KkButton variant="quiet" onClick={() => setStep("parent")}>
            Revenir aux réglages
          </KkButton>
        </div>
      </main>
    );
  }

  // step === "child"
  return (
    <Page width="page">
      <ScreenHeader
        leading={<Mascotte expression="joie" taille={88} decorative />}
        title="Choisis ton personnage"
        subtitle="Ton avatar, ta couleur et ton univers. Tu pourras les changer plus tard."
      />
        <Panel>
          <div className="kk-field">
            <span>Ton avatar</span>
            <AvatarEditor
              style={style}
              options={options}
              onChange={(s, o) => {
                setStyle(s);
                setOptions(o);
              }}
            />
          </div>

          <div className="kk-field">
            <span>Ta couleur</span>
            <div className="kk-chips" role="group" aria-label="Couleur">
              {AVATAR_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setCouleur(c)}
                  aria-label={`Couleur ${c}`}
                  aria-pressed={couleur === c}
                  className="kk-couleur"
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>

          <div className="kk-field">
            <span>Ton univers</span>
            <div className="kk-univers-choix">
              {UNIVERS_LIST.map((u) => (
                <button
                  key={u.id}
                  className="kk-univers-tile"
                  aria-pressed={univers === u.id}
                  onClick={() => setUnivers(u.id)}
                >
                  <u.Vignette size={72} />
                  <span className="kk-univers-tile__nom">{u.label}</span>
                  <span className="kk-univers-tile__monnaie">
                    <u.MonnaieIcon size={16} /> {u.monnaie}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {error && <Feedback kind="error">{error}</Feedback>}

          <KkButton variant="accent" size="big" block disabled={saving} loading={saving} onClick={() => void finish()}>
            C’est parti !
          </KkButton>
        </Panel>
    </Page>
  );
}
