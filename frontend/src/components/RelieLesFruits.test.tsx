import { describe, it, expect, vi, afterEach, beforeAll } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { RelieLesFruits, type ResultatGrille } from "./RelieLesFruits";
import type { GrilleRelie } from "../domain/jeux/relie";

// Grille 3x3, 2 paires (pomme, banane), entierement remplie.
const G: GrilleRelie = {
  id: "render-3x3",
  palier: 1,
  w: 3,
  h: 3,
  paires: [
    { fruit: "pomme", chemin: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]] },
    { fruit: "banane", chemin: [[0, 1], [0, 2], [1, 2], [1, 1]] },
  ],
};

describe("RelieLesFruits (rendu)", () => {
  it("affiche la consigne, la grille et les boutons", () => {
    render(<RelieLesFruits grille={G} profil={null} onTermine={() => {}} />);
    expect(screen.getByText(/Relie les fruits pareils/i)).toBeInTheDocument();
    expect(screen.getAllByRole("gridcell")).toHaveLength(9);
    // Les deux fruits (bouts) sont affiches (2 bouts chacun -> 4 images).
    expect(screen.getAllByAltText(/pomme/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByAltText(/banane/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("button", { name: /Annuler/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Recommencer/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /indice/i })).toBeInTheDocument();
  });

  it("deux indices relient toutes les paires -> victoire (avec indice)", () => {
    const onTermine = vi.fn<(r: ResultatGrille) => void>();
    render(<RelieLesFruits grille={G} profil={null} onTermine={onTermine} />);
    const indice = screen.getByRole("button", { name: /indice/i });
    fireEvent.click(indice); // revele la paire 0
    expect(onTermine).not.toHaveBeenCalled();
    fireEvent.click(indice); // revele la paire 1 -> grille remplie
    expect(onTermine).toHaveBeenCalledTimes(1);
    expect(onTermine.mock.calls[0][0].reussi).toBe(true);
    expect(onTermine.mock.calls[0][0].avecIndice).toBe(true);
  });
});

// Retour d'Iris (08/12) : « si on s'arrete on ne peut plus repartir ».
// jsdom n'a pas de geometrie : elementFromPoint renvoie la case dont l'index
// est passe en clientX.
describe("RelieLesFruits (doigt leve, reprise)", () => {
  const origine = document.elementFromPoint;
  beforeAll(() => {
    // jsdom n'a pas PointerEvent : sans lui, clientX n'arrive pas au composant.
    if (typeof window.PointerEvent === "undefined") {
      class PointerEventPolyfill extends MouseEvent {
        pointerId: number;
        constructor(type: string, init: PointerEventInit = {}) {
          super(type, init);
          this.pointerId = init.pointerId ?? 1;
        }
      }
      window.PointerEvent = PointerEventPolyfill as unknown as typeof PointerEvent;
    }
  });
  afterEach(() => {
    document.elementFromPoint = origine;
  });
  function monter(onTermine = vi.fn<(r: ResultatGrille) => void>()) {
    render(<RelieLesFruits grille={G} profil={null} onTermine={onTermine} />);
    const cases = screen.getAllByRole("gridcell");
    document.elementFromPoint = ((x: number) => cases[x] ?? null) as typeof document.elementFromPoint;
    const board = screen.getByRole("grid");
    const doigt = {
      poser: (c: number) => fireEvent.pointerDown(board, { clientX: c, clientY: 0, pointerId: 1 }),
      glisser: (c: number) => fireEvent.pointerMove(board, { clientX: c, clientY: 0, pointerId: 1 }),
      lever: (c: number) => fireEvent.pointerUp(board, { clientX: c, clientY: 0, pointerId: 1 }),
    };
    return { doigt, onTermine };
  }

  it("lever le doigt au milieu d'un trait puis reprendre depuis son bout : la grille se termine", () => {
    const { doigt, onTermine } = monter();
    // Pomme : 0 -> 3 -> 6, doigt leve.
    doigt.poser(0); doigt.glisser(3); doigt.glisser(6); doigt.lever(6);
    expect(screen.getByText("3 / 9 cases remplies")).toBeInTheDocument();
    // On repose le doigt sur le BOUT (case 6, pas un fruit) et on continue.
    doigt.poser(6); doigt.glisser(7); doigt.glisser(8); doigt.lever(8);
    // Banane d'une traite.
    doigt.poser(1); doigt.glisser(2); doigt.glisser(5); doigt.glisser(4); doigt.lever(4);
    expect(onTermine).toHaveBeenCalledTimes(1);
    expect(onTermine.mock.calls[0][0].avecIndice).toBe(false);
  });

  it("geste annule par le systeme (pointercancel) puis reprise : pas de blocage", () => {
    const { doigt, onTermine } = monter();
    doigt.poser(0); doigt.glisser(3);
    fireEvent.pointerCancel(screen.getByRole("grid"), { pointerId: 1 });
    doigt.poser(3); doigt.glisser(6); doigt.glisser(7); doigt.glisser(8); doigt.lever(8);
    doigt.poser(1); doigt.glisser(2); doigt.glisser(5); doigt.glisser(4); doigt.lever(4);
    expect(onTermine).toHaveBeenCalledTimes(1);
  });

  it("changement d'onglet en plein trait (pas de pointerup) puis retour : on reprend", () => {
    const { doigt, onTermine } = monter();
    doigt.poser(0); doigt.glisser(3);
    act(() => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
    // Le trace n'est plus « en cours » : glisser sans toucher ne fait rien.
    doigt.glisser(6);
    expect(screen.getByText("2 / 9 cases remplies")).toBeInTheDocument();
    doigt.poser(3); doigt.glisser(6); doigt.glisser(7); doigt.glisser(8); doigt.lever(8);
    doigt.poser(1); doigt.glisser(2); doigt.glisser(5); doigt.glisser(4); doigt.lever(4);
    expect(onTermine).toHaveBeenCalledTimes(1);
  });

  it("poser le doigt sur une case vide ne fait rien", () => {
    const { doigt } = monter();
    doigt.poser(7); doigt.glisser(8); doigt.lever(8);
    expect(screen.getByText("0 / 9 cases remplies")).toBeInTheDocument();
  });
});
