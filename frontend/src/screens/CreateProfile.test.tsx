// Creation de profil (refonte phase 3) : parcours parent -> passage de la
// tablette -> choix de l'enfant, interrupteurs du kit, bouton desactive lisible.
import { beforeAll, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

vi.mock("../lib/api", async (orig) => ({ ...(await orig<typeof import("../lib/api")>()), createProfil: vi.fn() }));

import { CreateProfile } from "./CreateProfile";

beforeAll(() => {
  if (!("ResizeObserver" in globalThis)) {
    (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

describe("CreateProfile (refonte)", () => {
  it("Continuer attend un surnom, puis passage de la tablette et choix de l'enfant", () => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    render(<CreateProfile foyerId="f1" matieres={[]} onDone={() => {}} onCancel={() => {}} />);
    const cont = screen.getByRole("button", { name: "Continuer" });
    expect(cont).toBeDisabled();
    expect(screen.getByText("Indique un surnom pour continuer.")).toBeInTheDocument();
    // Temps d'ecran : interrupteurs (role switch) qui revelent le champ minutes.
    fireEvent.click(screen.getByRole("switch", { name: "Limiter le temps par jour" }));
    expect(screen.getByLabelText("Minutes par jour")).toBeInTheDocument();
    // Unite visible (audit final A6) et Calcul « toujours » inclus, sans cadenas (B8).
    expect(screen.getByText("minutes par jour")).toBeInTheDocument();
    expect(screen.getByLabelText("Calcul : toujours inclus")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("Ex. Lou"), { target: { value: "Iris" } });
    expect(cont).toBeEnabled();
    fireEvent.click(cont);
    expect(screen.getByRole("heading", { name: "Tends la tablette à ton enfant" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /C’est moi/ }));
    expect(screen.getByRole("heading", { name: "Choisis ton personnage" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /C’est parti/ })).toBeInTheDocument();
  });
});
