import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { VillageDessine } from "./VillageDessine";
import type { BatimentVue } from "./useVillage";
import { BATIMENTS, cibleBatiment } from "../../domain/village/batiments";

const PROFIL = { classe: "CE2" as const, matieres_actives: ["MA", "FR", "QM", "EMC"] };

function vues(etape = 2): BatimentVue[] {
  return BATIMENTS.map((def) => ({
    def,
    etape,
    manque: def.id === "ecole" ? { quoi: "niveaux", combien: 5, matiere: "en français" } : null,
    cible: cibleBatiment(def, PROFIL, false),
  }));
}

describe("VillageDessine", () => {
  it("affiche les 11 bâtiments, avec matière et texte alternatif", () => {
    render(<VillageDessine batiments={vues()} passages={[]} onOuvrir={vi.fn()} />);
    expect(screen.getAllByRole("button", { name: /étape 2 sur 4/ })).toHaveLength(11);
    expect(screen.getByAltText("L'école, étape 2 sur 4")).toHaveAttribute("src", "/village/village_breton/ecole-2.webp");
    expect(screen.getByAltText("L'école, étape 2 sur 4")).toHaveAttribute("loading", "lazy");
    expect(screen.getByRole("button", { name: /Défi chrono/ })).toBeInTheDocument();
  });

  it("toucher un bâtiment ouvre sa fiche, puis la matière", () => {
    const onOuvrir = vi.fn();
    render(<VillageDessine batiments={vues(3)} passages={[]} onOuvrir={onOuvrir} />);
    fireEvent.click(screen.getByRole("button", { name: /L'école, étape 3 sur 4/ }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Étape 3 sur 4");
    expect(screen.getByRole("dialog")).toHaveTextContent("Gagne encore 5 niveaux en français et l'école va grandir !");
    fireEvent.click(screen.getByRole("button", { name: "J'y vais !" }));
    expect(onOuvrir).toHaveBeenCalledWith({ vers: "seance", matiere: "FR" });
  });

  it("bâtiment fermé : la fiche explique, sans bouton pour y aller", () => {
    const onOuvrir = vi.fn();
    render(<VillageDessine batiments={vues()} passages={[]} onOuvrir={onOuvrir} />);
    fireEvent.click(screen.getByRole("button", { name: /Le château/ }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Ce bâtiment s'ouvrira au CM1.");
    expect(screen.queryByRole("button", { name: "J'y vais !" })).toBeNull();
  });

  it("passage d'étape : une fête, puis plus rien après « Super ! »", async () => {
    render(<VillageDessine batiments={vues(3)} passages={[{ id: "ecole", de: 2, vers: 3 }]} onOuvrir={vi.fn()} />);
    expect(screen.getByRole("dialog")).toHaveTextContent("L'école a grandi : étape 3 sur 4 !");
    // Le bouton arrive apres l'animation (~1,7 s).
    fireEvent.click(await screen.findByRole("button", { name: "Super !" }, { timeout: 4000 }));
    expect(screen.queryByText("L'école a grandi : étape 3 sur 4 !")).toBeNull();
  });

  it("image manquante : repli dessiné avec le même texte alternatif", () => {
    render(<VillageDessine batiments={vues()} passages={[]} onOuvrir={vi.fn()} />);
    const img = screen.getByAltText("Le phare, étape 2 sur 4");
    fireEvent.error(img);
    expect(screen.getByRole("img", { name: "Le phare, étape 2 sur 4" }).tagName).toBe("SPAN");
  });

  it("scène : 11 bâtiments placés, pancartes, mascotte, décor sans texte", () => {
    const { container } = render(<VillageDessine batiments={vues()} passages={[]} onOuvrir={vi.fn()} affichage="scene" />);
    const scene = screen.getByTestId("village-scene");
    expect(scene).toHaveAttribute("data-format", "paysage");
    const boutons = container.querySelectorAll(".kk-vs-batiment");
    expect(boutons).toHaveLength(11);
    for (const b of boutons) {
      const st = (b as HTMLElement).style;
      expect(parseFloat(st.left)).toBeGreaterThanOrEqual(0);
      expect(parseFloat(st.left) + parseFloat(st.width)).toBeLessThanOrEqual(100);
      expect(parseFloat(st.top)).toBeGreaterThanOrEqual(0);
      expect(parseFloat(st.top) + parseFloat(st.height)).toBeLessThanOrEqual(100);
    }
    expect(container.querySelectorAll(".kk-vs-pancarte")).toHaveLength(11);
    expect(container.querySelector(".kk-vs-mascotte")).not.toBeNull();
    expect(container.querySelector(".kk-vs-decor text")).toBeNull();
    // Ordre de lecture = ordre logique des batiments (pas l'ordre d'affichage).
    expect([...boutons].map((b) => (b as HTMLElement).dataset.batiment)).toEqual(BATIMENTS.map((b) => b.id));
  });

  it("scène : bâtiments fermés avec cadenas (CE2 : moulin, château, port)", () => {
    const { container } = render(<VillageDessine batiments={vues()} passages={[]} onOuvrir={vi.fn()} affichage="scene" />);
    const fermes = [...container.querySelectorAll(".kk-vs-batiment.kk-vd-batiment--ferme")].map((b) => (b as HTMLElement).dataset.batiment);
    expect(fermes.sort()).toEqual(["chateau", "moulin", "port"]);
    expect(screen.getByRole("button", { name: /Le moulin.*fermé/ })).toBeInTheDocument();
  });

  it("scène : toucher la pancarte ouvre aussi la fiche", () => {
    const { container } = render(<VillageDessine batiments={vues(3)} passages={[]} onOuvrir={vi.fn()} affichage="scene" />);
    fireEvent.click(container.querySelector("[data-pancarte=ecole]")!);
    expect(screen.getByRole("dialog")).toHaveTextContent("L'école");
  });

  it("l'ancienne grille reste disponible (interrupteur)", () => {
    const { container } = render(<VillageDessine batiments={vues()} passages={[]} onOuvrir={vi.fn()} affichage="grille" />);
    expect(container.querySelector(".kk-vd-grille")).not.toBeNull();
    expect(screen.queryByTestId("village-scene")).toBeNull();
    expect(screen.getAllByRole("button", { name: /étape 2 sur 4/ })).toHaveLength(11);
  });
});
