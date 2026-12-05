// « Les briques » : rendu du composant dans un DOM (jsdom). Le canvas n'est pas
// dessine (jsdom n'implemente pas getContext), mais l'IHM (titre, infos,
// commandes tactiles, apercu de la piece suivante, bouton quitter) doit etre la
// et la sortie unique (retour + confirmation) doit appeler onQuitter.
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { EcranFin, JeuBriques, couleursPlateau } from "./JeuBriques";
import { NOM_JEU } from "../domain/jeux/briques/moteur";

describe("JeuBriques (rendu)", () => {
  it("affiche le nom « Les briques », les infos et les commandes tactiles", () => {
    render(<JeuBriques onFini={() => {}} onQuitter={() => {}} />);

    expect(NOM_JEU).toBe("Les briques");
    expect(screen.getByText("Les briques")).toBeInTheDocument();
    expect(screen.getByText("Lignes")).toBeInTheDocument();
    expect(screen.getByText("Score")).toBeInTheDocument();
    expect(screen.getByText("Temps")).toBeInTheDocument();

    expect(screen.getByRole("button", { name: /Gauche/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Tourner/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Descendre/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Droite/i })).toBeInTheDocument();
    // Apercu de la prochaine piece present.
    expect(screen.getByLabelText(/Prochaine pièce/i)).toBeInTheDocument();
  });

  it("jamais la marque « Tetris »", () => {
    const { container } = render(<JeuBriques onFini={() => {}} onQuitter={() => {}} />);
    expect(container.textContent?.toLowerCase()).not.toContain("tetris");
  });

  it("titre h1 et une seule sortie : « Quitter » demande confirmation, puis appelle onQuitter", () => {
    const onQuitter = vi.fn();
    render(<JeuBriques onFini={() => {}} onQuitter={onQuitter} />);
    expect(screen.getByRole("heading", { level: 1, name: "Les briques" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Quitter/i })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: /Quitter le jeu/i }));
    expect(onQuitter).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Arrêter la partie/i }));
    expect(onQuitter).toHaveBeenCalledTimes(1);
  });

  it("« Continuer à jouer » ferme la confirmation sans quitter", () => {
    const onQuitter = vi.fn();
    render(<JeuBriques onFini={() => {}} onQuitter={onQuitter} />);
    fireEvent.click(screen.getByRole("button", { name: /Quitter le jeu/i }));
    fireEvent.click(screen.getByRole("button", { name: /Continuer à jouer/i }));
    expect(onQuitter).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: /Arrêter la partie/i })).not.toBeInTheDocument();
  });

  it("couleursPlateau lit les tokens du theme (fond et quadrillage)", () => {
    const el = document.createElement("div");
    el.style.setProperty("--kk-bg", "#1c1917");
    el.style.setProperty("--kk-border", "#44403c");
    document.body.appendChild(el);
    expect(couleursPlateau(el)).toEqual({ fond: "#1c1917", ligne: "#44403c" });
    expect(couleursPlateau(null).fond).toBe("#FFFFFF");
    el.remove();
  });

  it("quitter en cours de partie signale UN abandon (score/lignes), puis quitte", () => {
    const onAbandon = vi.fn();
    const onQuitter = vi.fn();
    const onFini = vi.fn();
    const { unmount } = render(<JeuBriques onFini={onFini} onQuitter={onQuitter} onAbandon={onAbandon} />);
    fireEvent.click(screen.getByRole("button", { name: /Quitter le jeu/i }));
    fireEvent.click(screen.getByRole("button", { name: /Arrêter la partie/i }));
    expect(onAbandon).toHaveBeenCalledTimes(1);
    expect(onAbandon.mock.calls[0][0]).toMatchObject({ score: 0, lignes: 0 });
    expect(onQuitter).toHaveBeenCalledTimes(1);
    // Le demontage qui suit ne re-signale pas d'abandon.
    unmount();
    expect(onAbandon).toHaveBeenCalledTimes(1);
    expect(onFini).not.toHaveBeenCalled();
  });

  it("demontage avant le moindre tick (double montage StrictMode) : aucun faux abandon", () => {
    const onAbandon = vi.fn();
    const { unmount } = render(<JeuBriques onFini={() => {}} onQuitter={() => {}} onAbandon={onAbandon} />);
    unmount();
    expect(onAbandon).not.toHaveBeenCalled();
  });
});

describe("EcranFin (Dialog accessible)", () => {
  const RES = { score: 120, lignes: 3 } as unknown as Parameters<typeof EcranFin>[0]["resultat"];

  it("fenetre de dialogue nommee, focus sur « Rejouer », Echap ne ferme pas", async () => {
    const onRejouer = vi.fn();
    const onQuitter = vi.fn();
    render(<EcranFin resultat={RES} onRejouer={onRejouer} onQuitter={onQuitter} />);
    const dlg = await screen.findByRole("dialog", { name: /Bravo/i });
    expect(dlg).toHaveTextContent("Tu as fait 3 lignes !");
    expect(dlg).toHaveTextContent("Score : 120");
    await waitFor(() => expect(screen.getByRole("button", { name: "Rejouer" })).toHaveFocus());
    fireEvent.keyDown(dlg, { key: "Escape" });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(onQuitter).not.toHaveBeenCalled();
  });

  it("« Rejouer » et « Terminer » appellent leurs actions", async () => {
    const onRejouer = vi.fn();
    const onQuitter = vi.fn();
    render(<EcranFin resultat={RES} onRejouer={onRejouer} onQuitter={onQuitter} />);
    fireEvent.click(await screen.findByRole("button", { name: "Rejouer" }));
    fireEvent.click(screen.getByRole("button", { name: "Terminer" }));
    expect(onRejouer).toHaveBeenCalledTimes(1);
    expect(onQuitter).toHaveBeenCalledTimes(1);
  });
});
