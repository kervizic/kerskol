// Filet de securite d'interface : une erreur de rendu dans un ecran affiche un
// message bienveillant (mascotte + « Reessayer » / « Retour a l'accueil »)
// au lieu d'un ecran blanc (audit phase 1, P1 n°6).
//
// `resetKey` : quand il change (ex. le chemin de l'ecran), l'erreur est oubliee
// et l'ecran se re-rend normalement.
import { Component, type ErrorInfo, type ReactNode } from "react";
import { RotateCcw, House } from "lucide-react";
import { Mascotte } from "../Mascotte";
import { KkButton } from "./Button";

export interface ErrorBoundaryProps {
  children: ReactNode;
  resetKey?: unknown;
  /** Retour a l'accueil ; par defaut, rechargement sur « / ». */
  onHome?: () => void;
  /** Rapport facultatif (journal, telemetrie). */
  onError?: (error: Error, info: ErrorInfo) => void;
}

interface State {
  error: Error | null;
  resetKey: unknown;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, State> {
  state: State = { error: null, resetKey: this.props.resetKey };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  static getDerivedStateFromProps(props: ErrorBoundaryProps, state: State): Partial<State> | null {
    if (props.resetKey !== state.resetKey) return { error: null, resetKey: props.resetKey };
    return null;
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    this.props.onError?.(error, info);
    if (import.meta.env.DEV) {
      // Developpement seulement : trace lisible dans la console.
      console.error("[ErrorBoundary]", error, info.componentStack);
    }
  }

  private retry = () => this.setState({ error: null });

  private home = () => {
    this.setState({ error: null });
    if (this.props.onHome) this.props.onHome();
    else window.location.assign("/");
  };

  render() {
    if (!this.state.error) return this.props.children;
    return <ErrorScreen onRetry={this.retry} onHome={this.home} />;
  }
}

export function ErrorScreen({ onRetry, onHome }: { onRetry: () => void; onHome: () => void }) {
  return (
    <main className="kk-error-screen" role="alert" aria-live="assertive">
      <Mascotte expression="encourage" taille={128} decorative />
      <h1 className="kk-screen-title">Oups, un petit souci</h1>
      <p className="kk-error-screen__text">
        Cet écran n’a pas pu s’afficher. Ce n’est pas de ta faute ! On peut réessayer, ou revenir à l’accueil.
      </p>
      <div className="kk-error-screen__actions">
        <KkButton variant="accent" size="big" block icon={RotateCcw} onClick={onRetry}>
          Réessayer
        </KkButton>
        <KkButton variant="secondary" block icon={House} onClick={onHome}>
          Retour à l’accueil
        </KkButton>
      </div>
    </main>
  );
}
