import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { FluidProvider } from "@/lib/fluid-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ErrorBoundary } from "@/components/kit/ErrorBoundary";
import { App } from "./App";
import { syncDarkClass, watchSystemScheme } from "./theme/mode";
import { installerDeverrouillageAudio } from "./lib/voix/player";
import { deverrouillerWebAudio } from "./lib/voix/audioEngine";

// Tokens du theme (police Andika auto-hebergee incluse) : importe via Vite ->
// empreinte de contenu, cache long propre. Puis styles de l'app.
// (Le mecanisme de mise a jour app-version.js est charge par index.html via
//  <script src="/theme/app-version.js">, servi depuis public/theme.)
import "../theme/tokens.css";
import "./styles/tailwind.css";
import "./styles/kerskol-theme.css";
import "./styles/app.css";

// Classe .dark (composants @fluid) : deja posee par theme-init.js, puis suivie
// en direct quand l'OS change de mode (mode auto).
syncDarkClass();
watchSystemScheme();

// Voix : le PREMIER toucher/clic de l'enfant, ou qu'il soit (village, seance de
// Vivre ensemble...), deverrouille l'audio sur iPhone. Avant, seuls le clavier
// de calcul et le haut-parleur le faisaient.
installerDeverrouillageAudio(deverrouillerWebAudio);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* Systeme @fluid : MotionConfig reducedMotion="user" (le reglage systeme
        « reduire les animations » coupe transformations et mises en page,
        les fondus restent), forme, taille et icones des composants. */}
    <FluidProvider>
      {/* Infobulles : un fournisseur unique (enchainement sans delai entre
          boutons voisins). Filet d'erreur racine en dernier recours. */}
      <TooltipProvider>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </TooltipProvider>
    </FluidProvider>
  </StrictMode>
);

// Service worker minimal (PWA). Enregistre hors mode demo.
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      /* pas de PWA si l'enregistrement echoue : sans impact fonctionnel */
    });
  });
}
