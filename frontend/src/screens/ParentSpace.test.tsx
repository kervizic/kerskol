// Espace parent (refonte phase 3) : onglets par enfant qui CONSERVENT la saisie,
// barre « Enregistrer », message de confirmation (sonner), interrupteurs du kit.
// (Les onglets Radix s activent a l appui : mouseDown, pas click.)
import { beforeAll, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { DEMO_PROFILS } from "../lib/demo";

const updateProfil = vi.fn(async (_id: string, _patch: unknown) => {});
vi.mock("../lib/api", async (orig) => {
  const real = await orig<typeof import("../lib/api")>();
  const vide = async () => [];
  return {
    ...real,
    getJournal: vide,
    listLiensEnAttente: vide,
    getDefiResume: vide,
    getEcritureProductions: vide,
    getPartiesJeu: vide,
    getPartiesBriques: vide,
    listerMaitresse: vide,
    getHistoriqueMaitresse: vide,
    updateProfil: (id: string, patch: unknown) => updateProfil(id, patch),
    reglerMatieres: async () => {},
    reglerAutorisationMatieres: async () => {},
  };
});

import { ParentSpace } from "./ParentSpace";

beforeAll(() => {
  if (!("ResizeObserver" in globalThis)) {
    (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  if (!window.matchMedia) {
    window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as typeof window.matchMedia;
  }
});

function renderEspace() {
  return render(
    <ParentSpace
      foyerId="f1"
      profils={DEMO_PROFILS}
      onProfilChange={() => {}}
      onAddChild={() => {}}
      onExit={() => {}}
      onBiblio={() => {}}
      onFoyerDeleted={() => {}}
    />,
  );
}

describe("ParentSpace (refonte)", () => {
  it("un onglet par enfant ; seul l'enfant choisi est affiché", () => {
    renderEspace();
    const [a, b] = DEMO_PROFILS;
    expect(screen.getByRole("tab", { name: a.surnom })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("heading", { level: 2, name: a.surnom })).toBeVisible();
    fireEvent.mouseDown(screen.getByRole("tab", { name: b.surnom }), { button: 0 });
    expect(screen.getByRole("tab", { name: b.surnom })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel", { name: b.surnom })).toBeVisible();
  });

  it("changer d'onglet ne perd pas une modification non enregistrée, puis Enregistrer", async () => {
    renderEspace();
    const [a, b] = DEMO_PROFILS;
    const panelA = screen.getByRole("tabpanel", { name: a.surnom });
    const voix = within(panelA).getByRole("switch", { name: /voix haute/ });
    fireEvent.click(voix);
    expect(within(panelA).getByText("Modifications non enregistrées")).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole("tab", { name: b.surnom }), { button: 0 });
    fireEvent.mouseDown(screen.getByRole("tab", { name: a.surnom }), { button: 0 });
    expect(within(panelA).getByText("Modifications non enregistrées")).toBeInTheDocument();
    fireEvent.click(within(panelA).getByRole("button", { name: "Enregistrer" }));
    await waitFor(() => expect(updateProfil).toHaveBeenCalledTimes(1));
    expect(updateProfil.mock.calls[0][0]).toBe(a.id);
    expect(await screen.findByText(new RegExp(`Réglages de ${a.surnom} enregistrés`))).toBeInTheDocument();
  });
});

describe("fmtJournal (journal des réglages en clair)", () => {
  it("codes de matière, booléens, minutes et valeurs vides", async () => {
    const { fmtJournal } = await import("./ParentSpace");
    expect(fmtJournal("matieres_actives", ["MA", "FR"])).toBe("Maths, Français");
    expect(fmtJournal("lecture_auto", true)).toBe("oui");
    expect(fmtJournal("limite_jour_min", 20)).toBe("20 min");
    expect(fmtJournal("limite_jour_min", null)).toBe("pas de limite");
  });
});
