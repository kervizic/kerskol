// Vitrine du kit d'interface Kerskol (dev uniquement : /kit.html).
// Sert a la revue visuelle et aux captures (390 / 820 / 1280, clair / sombre)
// des composants partages, en zone enfant et parent, avec l'accent d'un enfant.
import { StrictMode, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Play, Timer, Gamepad2, BookOpen, Grid3x3, Volume2, Settings, Plus } from "lucide-react";
import { FluidProvider } from "@/lib/fluid-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  KkButton,
  IconButton,
  IconToolbar,
  Page,
  ScreenHeader,
  SplitLayout,
  CardGrid,
  Panel,
  ChoiceCheckbox,
  SwitchRow,
  TextField,
  ErrorScreen,
  ChoiceCard,
} from "@/components/kit";
import { GoogleButton, LegalLinks, Feedback } from "@/components/ui";
import { accentVars } from "@/theme/childColors";
import { effectiveDark, syncDarkClass } from "@/theme/mode";
import "../theme/tokens.css";
import "../src/styles/tailwind.css";
import "../src/styles/kerskol-theme.css";
import "../src/styles/app.css";

syncDarkClass();

function Section({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div data-kit={id} className="border-b border-[color:var(--kk-border)] py-[var(--kk-space-5)]">
      {children}
    </div>
  );
}

function ZoneEnfant() {
  const [matieres, setMatieres] = useState({ maths: true, francais: true, sciences: false });
  return (
    <div style={accentVars("#2F855A", effectiveDark())}>
      <Page zone="enfant" width="page">
        <ScreenHeader
          title="Le port des maths"
          subtitle="Zone enfant : texte 18 px, cibles 48 px, accent de l'enfant (vert)."
          onBack={() => {}}
          backLabel="Retour au village"
          actions={
            <IconToolbar label="Outils de la séance">
              <IconButton icon={Grid3x3} label="Pavé numérique" />
              <IconButton icon={Volume2} label="Relire la consigne" />
              <IconButton icon={Settings} label="Réglages" />
            </IconToolbar>
          }
        />
        <Section id="boutons-enfant">
          <div className="flex flex-col gap-[var(--kk-space-3)] sm:max-w-[420px]">
            <KkButton variant="accent" size="big" block icon={Play}>
              C'est parti !
            </KkButton>
            <KkButton variant="secondary" block icon={Timer}>
              Défi chrono
            </KkButton>
            <KkButton variant="secondary" block icon={Gamepad2}>
              Maison des jeux
            </KkButton>
            <KkButton variant="accent" block disabled>
              Continuer (désactivé)
            </KkButton>
            <KkButton variant="quiet">Plus tard</KkButton>
          </div>
        </Section>
        <Section id="cartes-enfant">
          <CardGrid min="14rem">
            {["Un jour dans la seigneurie", "Perrine et la cathédrale", "Un apprenti peintre à Amboise", "Le tour du monde de Magellan"].map((t, i) => (
              <ChoiceCard
                key={t}
                title={t}
                description="Le Moyen Âge, vers 1200"
                leading={<BookOpen aria-hidden="true" />}
                label={`Lire « ${t} »`}
                selected={i === 0}
                onClick={() => {}}
              />
            ))}
          </CardGrid>
        </Section>
        <Section id="formulaire-enfant">
          <Panel title="Choisis tes matières" description="Toute la ligne se touche, pas seulement la case.">
            <div className="flex flex-col">
              <ChoiceCheckbox label="Mathématiques" checked={matieres.maths} onCheckedChange={(v) => setMatieres({ ...matieres, maths: v })} />
              <ChoiceCheckbox label="Français" checked={matieres.francais} onCheckedChange={(v) => setMatieres({ ...matieres, francais: v })} />
              <ChoiceCheckbox label="Sciences" description="Bientôt disponible" checked={matieres.sciences} onCheckedChange={() => {}} disabled />
            </div>
          </Panel>
        </Section>
      </Page>
    </div>
  );
}

function ZoneParent() {
  const [auto, setAuto] = useState(true);
  const [voix, setVoix] = useState(false);
  const [prenom, setPrenom] = useState("");
  return (
    <Page zone="parent" width="wide">
      <ScreenHeader
        title="Espace parent"
        subtitle="Zone parent : texte 16 px, cibles 44 px, mise en page 2 colonnes sur ordinateur."
        onBack={() => {}}
        backLabel="Retour à « Qui joue ? »"
        actions={
          <KkButton variant="accent" icon={Plus}>
            Ajouter un enfant
          </KkButton>
        }
      />
      <SplitLayout
        asideLabel="Enfants du foyer"
        aside={
          <Panel title="Enfants">
            <div className="flex flex-col gap-[var(--kk-space-2)]">
              <KkButton variant="secondary" block>Lou</KkButton>
              <KkButton variant="quiet" block>Naël</KkButton>
            </div>
          </Panel>
        }
      >
        <Panel title="Lecture à voix haute" description="Réglages de l'appareil.">
          <SwitchRow label="Lire les consignes automatiquement" checked={auto} onToggle={() => setAuto(!auto)} />
          <SwitchRow label="Voix de la maîtresse" description="Voix enregistrée, sans réseau." checked={voix} onToggle={() => setVoix(!voix)} />
        </Panel>
        <Panel title="Profil" actions={<KkButton variant="accent">Enregistrer</KkButton>}>
          <TextField label="Prénom" hint="Comme l'appelle sa famille." value={prenom} onChange={(e) => setPrenom(e.target.value)} />
          <TextField label="Code enfant" value="12" onChange={() => {}} error="Le code doit contenir 4 chiffres." />
          <Feedback kind="success">Réglages enregistrés.</Feedback>
          <div className="flex flex-wrap gap-[var(--kk-space-2)]">
            <KkButton variant="secondary">Annuler</KkButton>
            <KkButton variant="danger">Supprimer le profil</KkButton>
          </div>
        </Panel>
        <Panel tone="plain" title="Connexion">
          <div className="max-w-[360px]">
            <GoogleButton onClick={() => {}} label="Se connecter avec Google" />
          </div>
          <LegalLinks />
        </Panel>
      </SplitLayout>
    </Page>
  );
}

function Kit() {
  const only = new URLSearchParams(location.search).get("zone");
  return (
    <FluidProvider>
      <TooltipProvider>
        {only !== "parent" && <ZoneEnfant />}
        {only !== "enfant" && <ZoneParent />}
        {!only && (
          <div data-kit="erreur" className="h-[560px] border-t border-[color:var(--kk-border)]">
            <ErrorScreen onRetry={() => {}} onHome={() => {}} />
          </div>
        )}
      </TooltipProvider>
    </FluidProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Kit />
  </StrictMode>,
);
