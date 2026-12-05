// Filet de securite d'interface : une erreur de rendu dans un ecran affiche un
// message bienveillant (mascotte + « Reessayer » / « Retour a l'accueil »)
// au lieu d'un ecran blanc (audit phase 1, P1 n°6).
//
// `resetKey` : quand il change (ex. le chemin de l'ecran), l'erreur est oubliee
// et l'ecran se re-rend normalement.
// Refonte phase 3 (etude des bibliotheques) : s'appuie sur react-error-boundary
// (resetKeys, fallbackRender) au lieu d'une classe maison. Meme API
// pour l'application : <ErrorBoundary resetKey onHome onError>.
import type { ErrorInfo, ReactNode } from "react";
import { ErrorBoundary as ReactErrorBoundary, type FallbackProps } from "react-error-boundary";
import { RotateCcw, House } from "lucide-react";
import { Mascotte } from "../Mascotte";
import type { ExpressionMascotte } from "@/domain/mascotte";
import { KkButton } from "./Button";

export interface ErrorBoundaryProps {
  children: ReactNode;
  resetKey?: unknown;
  /** Retour a l'accueil ; par defaut, rechargement sur « / ». */
  onHome?: () => void;
  /** Rapport facultatif (journal, telemetrie). */
  onError?: (error: Error, info: ErrorInfo) => void;
}

export function ErrorBoundary({ children, resetKey, onHome, onError }: ErrorBoundaryProps) {
  return (
    <ReactErrorBoundary
      fallbackRender={({ resetErrorBoundary }: FallbackProps) => (
        <ErrorScreen
          onRetry={resetErrorBoundary}
          onHome={() => {
            resetErrorBoundary();
            if (onHome) onHome();
            else window.location.assign("/");
          }}
        />
      )}
      resetKeys={[resetKey]}
      onError={(error, info) => {
        const err = error instanceof Error ? error : new Error(String(error));
        onError?.(err, info as ErrorInfo);
        if (import.meta.env.DEV) {
          // Developpement seulement : trace lisible dans la console.
          console.error("[ErrorBoundary]", err, info.componentStack);
        }
      }}
    >
      {children}
    </ReactErrorBoundary>
  );
}

export function ErrorScreen({ onRetry, onHome }: { onRetry: () => void; onHome: () => void }) {
  return (
    <MessageScreen
      alert
      title="Oups, un petit souci"
      actions={
        <>
          <KkButton variant="accent" size="big" block icon={RotateCcw} onClick={onRetry}>
            Réessayer
          </KkButton>
          <KkButton variant="secondary" block icon={House} onClick={onHome}>
            Retour à l’accueil
          </KkButton>
        </>
      }
    >
      Cet écran n’a pas pu s’afficher. Ce n’est pas de ta faute ! On peut réessayer, ou revenir à l’accueil.
    </MessageScreen>
  );
}

export interface MessageScreenProps {
  title: ReactNode;
  children?: ReactNode;
  /** Boutons (KkButton block), empiles sous le texte. */
  actions?: ReactNode;
  expression?: ExpressionMascotte;
  /** Message d'erreur : annonce immediate aux lecteurs d'ecran. */
  alert?: boolean;
}

/** Ecran plein de message (erreur, inscription fermee, e-mail a confirmer,
 *  espace reserve) : meme mascotte, meme ton, meme mise en page partout
 *  (audit final B5 : plus d'ecran « ancien style »). */
export function MessageScreen({ title, children, actions, expression = "encourage", alert }: MessageScreenProps) {
  return (
    <main
      className="kk-error-screen"
      role={alert ? "alert" : undefined}
      aria-live={alert ? "assertive" : undefined}
    >
      <Mascotte expression={expression} taille={128} decorative />
      <h1 className="kk-screen-title">{title}</h1>
      {children && <p className="kk-error-screen__text">{children}</p>}
      {actions && <div className="kk-error-screen__actions">{actions}</div>}
    </main>
  );
}
