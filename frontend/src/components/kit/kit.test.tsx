// Kit d'interface Kerskol (refonte phase 3, fondations).
import { describe, it, expect, vi, beforeAll } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Star } from "lucide-react";
import { KkButton, IconButton, IconToolbar, Page, ScreenHeader, Panel, ChoiceCheckbox, TextField, ErrorBoundary } from "./index";
import { GoogleButton, LegalLinks } from "../ui";

beforeAll(() => {
  // jsdom n'a pas ResizeObserver (Radix / @fluid l'utilisent pour mesurer).
  if (!("ResizeObserver" in globalThis)) {
    class RO {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal("ResizeObserver", RO);
  }
});

describe("KkButton", () => {
  it("rend un bouton cliquable avec son libelle", async () => {
    const onClick = vi.fn();
    render(<KkButton variant="accent" onClick={onClick}>Commencer</KkButton>);
    const btn = screen.getByRole("button", { name: "Commencer" });
    await userEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(btn).toHaveAttribute("data-kk-variant", "accent");
  });

  it("accent : libelle gras et >= 19 px (contraste « grand texte » sur l'accent)", () => {
    render(<KkButton variant="accent">Go</KkButton>);
    const cls = screen.getByRole("button").className;
    expect(cls).toContain("font-bold");
    expect(cls).toContain("max(19px");
  });

  it("desactive : pleine opacite et non cliquable", async () => {
    const onClick = vi.fn();
    render(<KkButton variant="accent" disabled onClick={onClick}>Continuer</KkButton>);
    const btn = screen.getByRole("button", { name: "Continuer" });
    expect(btn).toBeDisabled();
    expect(btn.className).toContain("disabled:not-aria-busy:opacity-100");
    await userEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("block : pleine largeur", () => {
    render(<KkButton block>Ok</KkButton>);
    expect(screen.getByRole("button").className).toContain("w-full");
  });
});

describe("IconButton / IconToolbar", () => {
  it("nom accessible obligatoire, etat enfonce annonce", async () => {
    const onClick = vi.fn();
    render(
      <IconToolbar label="Outils">
        <IconButton icon={Star} label="Favori" pressed onClick={onClick} />
      </IconToolbar>,
    );
    expect(screen.getByRole("toolbar", { name: "Outils" })).toBeInTheDocument();
    const btn = screen.getByRole("button", { name: "Favori" });
    expect(btn).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(btn);
    expect(onClick).toHaveBeenCalled();
  });
});

describe("Page / ScreenHeader / Panel", () => {
  it("landmark <main>, zone, titre h1 et bouton retour unique", async () => {
    const onBack = vi.fn();
    render(
      <Page zone="parent" width="wide">
        <ScreenHeader title="Espace parent" subtitle="Réglages du foyer" onBack={onBack} backLabel="Retour à l'accueil" />
        <Panel title="Matières">contenu</Panel>
      </Page>,
    );
    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("data-kk-zone", "parent");
    expect(screen.getByRole("heading", { level: 1, name: "Espace parent" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Matières" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Retour à l'accueil" }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("sans onBack : pas de bouton retour", () => {
    render(<ScreenHeader title="Village" />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("ChoiceCheckbox", () => {
  function Demo({ disabled = false }: { disabled?: boolean }) {
    const [v, setV] = useState(false);
    return <ChoiceCheckbox label="Mathématiques" description="CE2" checked={v} onCheckedChange={setV} disabled={disabled} />;
  }

  it("toute la ligne coche / decoche (cible >= 44 px)", async () => {
    render(<Demo />);
    const box = screen.getByRole("checkbox", { name: /Mathématiques/ });
    expect(box).not.toBeChecked();
    await userEvent.click(screen.getByText("Mathématiques"));
    expect(box).toBeChecked();
    expect(box).toHaveAccessibleDescription("CE2");
  });

  it("desactivee : ne change pas", async () => {
    render(<Demo disabled />);
    const box = screen.getByRole("checkbox", { name: /Mathématiques/ });
    await userEvent.click(screen.getByText("Mathématiques"));
    expect(box).not.toBeChecked();
  });
});

describe("TextField", () => {
  it("libelle relie au champ, erreur annoncee", () => {
    render(<TextField label="Prénom" value="" onChange={() => {}} error="Le prénom est obligatoire." />);
    const input = screen.getByLabelText("Prénom");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Le prénom est obligatoire.")).toBeInTheDocument();
  });

  it("aide affichee sans erreur", () => {
    render(<TextField label="Prénom" hint="Comme l'appelle sa famille." defaultValue="Iris" />);
    expect(screen.getByLabelText("Prénom")).toHaveValue("Iris");
    expect(screen.getByText("Comme l'appelle sa famille.")).toBeInTheDocument();
  });
});

describe("ErrorBoundary", () => {
  function Boom({ fail }: { fail: boolean }) {
    if (fail) throw new Error("rendu casse");
    return <p>Écran OK</p>;
  }

  it("erreur de rendu -> ecran de secours (plus d'ecran blanc)", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Boom fail />
      </ErrorBoundary>,
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Oups/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Réessayer/ })).toBeInTheDocument();
    spy.mockRestore();
  });

  it("changer de resetKey (autre ecran) efface l'erreur", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { rerender } = render(
      <ErrorBoundary resetKey="/a">
        <Boom fail />
      </ErrorBoundary>,
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
    rerender(
      <ErrorBoundary resetKey="/b">
        <Boom fail={false} />
      </ErrorBoundary>,
    );
    expect(screen.getByText("Écran OK")).toBeInTheDocument();
    spy.mockRestore();
  });

  it("« Retour à l'accueil » appelle onHome et transmet l'erreur a onError", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const onHome = vi.fn();
    const onError = vi.fn();
    render(
      <ErrorBoundary onHome={onHome} onError={onError}>
        <Boom fail />
      </ErrorBoundary>,
    );
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: "rendu casse" }), expect.anything());
    fireEvent.click(screen.getByRole("button", { name: /Retour à l’accueil/ }));
    expect(onHome).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });
});

describe("composants partages ui.tsx", () => {
  it("bouton Google : libelle complet, classe charte (jamais sur l'accent)", async () => {
    const onClick = vi.fn();
    render(<GoogleButton onClick={onClick} label="Se connecter avec Google" />);
    const btn = screen.getByRole("button", { name: "Se connecter avec Google" });
    expect(btn).toHaveClass("kk-google-btn");
    expect(btn).not.toHaveClass("kk-btn--accent");
    await userEvent.click(btn);
    expect(onClick).toHaveBeenCalled();
  });

  it("liens legaux accentues", () => {
    render(<LegalLinks />);
    for (const t of ["Mentions légales", "Confidentialité", "Conditions", "Crédits"]) {
      expect(screen.getByRole("link", { name: t })).toBeInTheDocument();
    }
  });
});

describe("FilterChips", () => {
  it("une seule valeur active (aria-pressed), clic = onChange", async () => {
    const { FilterChips } = await import("./FilterChips");
    const onChange = vi.fn();
    render(
      <FilterChips
        label="Filtrer"
        options={[{ id: "a", label: "Tous" }, { id: "b", label: "Animaux" }]}
        value="a"
        onChange={onChange}
      />,
    );
    expect(screen.getByRole("group", { name: "Filtrer" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tous" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Animaux" })).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(screen.getByRole("button", { name: "Animaux" }));
    expect(onChange).toHaveBeenCalledWith("b");
  });
});

describe("EmptyState", () => {
  it("affiche la phrase, la mascotte decorative et l'action", async () => {
    const { EmptyState } = await import("./EmptyState");
    const onAction = vi.fn();
    render(
      <EmptyState title="Ta frise est encore vide" actionLabel="Choisir un chapitre" onAction={onAction}>
        Fais un chapitre.
      </EmptyState>,
    );
    expect(screen.getByText("Ta frise est encore vide")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Choisir un chapitre" }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});

describe("MessageScreen et Loading", () => {
  it("MessageScreen : h1, texte et actions, role alert si erreur", async () => {
    const { MessageScreen } = await import("./ErrorBoundary");
    render(
      <MessageScreen alert title="Oups, le chargement n’a pas marché" actions={<button>Réessayer</button>}>
        Vérifie la connexion.
      </MessageScreen>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Oups, le chargement n’a pas marché" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Réessayer" })).toBeInTheDocument();
  });

  it("Loading n'apparait qu'apres 300 ms (pas de clignotement)", async () => {
    vi.useFakeTimers();
    const { Loading } = await import("../ui");
    const { act } = await import("@testing-library/react");
    render(<Loading />);
    expect(screen.queryByText("Un instant…")).not.toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(320);
    });
    expect(screen.getByText("Un instant…")).toBeInTheDocument();
    vi.useRealTimers();
  });
});
