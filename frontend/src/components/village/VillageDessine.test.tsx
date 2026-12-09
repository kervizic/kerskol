import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { VillageDessine } from "./VillageDessine";
import type { BatimentVue } from "./useVillage";
import { BATIMENTS, cibleBatiment } from "../../domain/village/batiments";
import { CLE_NOMS_VUS, DUREE_NOMS_MS } from "./SceneVillage";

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
  // Par defaut : les noms de la premiere visite ont deja ete montres.
  beforeEach(() => window.localStorage.setItem(CLE_NOMS_VUS, "1"));
  afterEach(() => window.localStorage.clear());

  it("affiche les 11 bâtiments, avec matière et texte alternatif", () => {
    render(<VillageDessine batiments={vues()} passages={[]} onOuvrir={vi.fn()} affichage="scene" />);
    expect(screen.getAllByRole("button", { name: /étape 2 sur 4/ })).toHaveLength(11);
    // Scene : dessin « pose au sol » (sans galette d'herbe).
    expect(screen.getByAltText("L'école, étape 2 sur 4")).toHaveAttribute("src", "/village/village_breton/sol/ecole-2.webp");
    expect(screen.getByAltText("L'école, étape 2 sur 4")).toHaveAttribute("loading", "lazy");
    expect(screen.getByRole("button", { name: /Défi chrono/ })).toBeInTheDocument();
  });

  it("grille : toucher un bâtiment ouvre sa fiche, puis la matière", () => {
    const onOuvrir = vi.fn();
    render(<VillageDessine batiments={vues(3)} passages={[]} onOuvrir={onOuvrir} affichage="grille" />);
    expect(screen.getByAltText("L'école, étape 3 sur 4")).toHaveAttribute("src", "/village/village_breton/ecole-3.webp");
    fireEvent.click(screen.getByRole("button", { name: /L'école, étape 3 sur 4/ }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Étape 3 sur 4");
    expect(screen.getByRole("dialog")).toHaveTextContent("Gagne encore 5 niveaux en français et l'école va grandir !");
    fireEvent.click(screen.getByRole("button", { name: "J'y vais !" }));
    expect(onOuvrir).toHaveBeenCalledWith({ vers: "seance", matiere: "FR" });
  });

  it("bâtiment fermé : la bulle explique, sans bouton pour y aller", () => {
    const onOuvrir = vi.fn();
    render(<VillageDessine batiments={vues()} passages={[]} onOuvrir={onOuvrir} affichage="scene" />);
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

  it("scène : 11 bâtiments placés, aucune pancarte permanente, mascotte, décor sans texte", () => {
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
    expect(container.querySelectorAll(".kk-vs-nom")).toHaveLength(0);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(container.querySelector(".kk-vs-mascotte")).not.toBeNull();
    expect(container.querySelector(".kk-vs-decor text")).toBeNull();
    // Ordre de lecture = ordre logique des batiments (pas l'ordre d'affichage).
    expect([...boutons].map((b) => (b as HTMLElement).dataset.batiment)).toEqual(BATIMENTS.map((b) => b.id));
  });

  it("scène : bâtiments fermés avec cadenas (CE2 : moulin, château, port)", () => {
    const { container } = render(<VillageDessine batiments={vues()} passages={[]} onOuvrir={vi.fn()} affichage="scene" />);
    const fermes = [...container.querySelectorAll(".kk-vs-batiment.kk-vd-batiment--ferme")].map((b) => (b as HTMLElement).dataset.batiment);
    expect(fermes.sort()).toEqual(["chateau", "moulin", "port"]);
    expect(container.querySelectorAll(".kk-vs-cadenas")).toHaveLength(3);
    expect(screen.getByRole("button", { name: /Le moulin.*fermé/ })).toBeInTheDocument();
  });

  it("scène : toucher un bâtiment ouvre SA bulle à côté de lui, puis la matière", () => {
    const onOuvrir = vi.fn();
    render(<VillageDessine batiments={vues(3)} passages={[]} onOuvrir={onOuvrir} affichage="scene" />);
    const ecole = screen.getByRole("button", { name: /L'école, étape 3 sur 4/ });
    expect(ecole).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(ecole);
    expect(ecole).toHaveAttribute("aria-expanded", "true");
    expect(ecole).toHaveClass("kk-vs-batiment--choisi");
    const bulle = screen.getByRole("dialog", { name: /Français/ });
    expect(bulle).toHaveAttribute("data-bulle", "ecole");
    expect(bulle.closest("[data-testid=village-scene]")).not.toBeNull();
    expect(bulle).toHaveTextContent("L'école");
    expect(bulle).toHaveTextContent("Étape 3 sur 4");
    expect(bulle).toHaveTextContent("Gagne encore 5 niveaux en français et l'école va grandir !");
    fireEvent.click(screen.getByRole("button", { name: "J'y vais !" }));
    expect(onOuvrir).toHaveBeenCalledWith({ vers: "seance", matiere: "FR" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("scène : un seul bâtiment ouvert à la fois ; toucher ailleurs ou Échap referme", () => {
    render(<VillageDessine batiments={vues(3)} passages={[]} onOuvrir={vi.fn()} affichage="scene" />);
    fireEvent.click(screen.getByRole("button", { name: /L'école/ }));
    fireEvent.click(screen.getByRole("button", { name: /L'épicerie/ }));
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(screen.getByRole("dialog")).toHaveAttribute("data-bulle", "epicerie");
    // Toucher le decor referme.
    fireEvent.click(screen.getByTestId("village-scene"));
    expect(screen.queryByRole("dialog")).toBeNull();
    // Echap referme et rend le focus au batiment.
    const poste = screen.getByRole("button", { name: /La poste/ });
    fireEvent.click(poste);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    // Toucher deux fois le meme batiment le referme aussi.
    fireEvent.click(poste);
    fireEvent.click(poste);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("scène : le bouton « ? » montre tous les noms quelques secondes", () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<VillageDessine batiments={vues()} passages={[]} onOuvrir={vi.fn()} affichage="scene" />);
      fireEvent.click(screen.getByRole("button", { name: "Voir les noms des bâtiments" }));
      expect(container.querySelectorAll(".kk-vs-nom")).toHaveLength(11);
      expect(container.querySelector("[data-nom=ecole]")).toHaveTextContent("Français");
      act(() => vi.advanceTimersByTime(DUREE_NOMS_MS + 50));
      expect(container.querySelectorAll(".kk-vs-nom")).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("scène : première visite, les noms s'affichent une fois puis s'effacent", () => {
    window.localStorage.clear();
    vi.useFakeTimers();
    try {
      const { container, unmount } = render(<VillageDessine batiments={vues()} passages={[]} onOuvrir={vi.fn()} affichage="scene" />);
      expect(container.querySelectorAll(".kk-vs-nom")).toHaveLength(11);
      act(() => vi.advanceTimersByTime(DUREE_NOMS_MS + 50));
      expect(container.querySelectorAll(".kk-vs-nom")).toHaveLength(0);
      unmount();
      const second = render(<VillageDessine batiments={vues()} passages={[]} onOuvrir={vi.fn()} affichage="scene" />);
      expect(second.container.querySelectorAll(".kk-vs-nom")).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("scène : toucher un nom ouvre la bulle du bâtiment", () => {
    const { container } = render(<VillageDessine batiments={vues(3)} passages={[]} onOuvrir={vi.fn()} affichage="scene" />);
    fireEvent.click(screen.getByRole("button", { name: "Voir les noms des bâtiments" }));
    fireEvent.click(container.querySelector("[data-nom=bibliotheque]")!);
    expect(screen.getByRole("dialog")).toHaveAttribute("data-bulle", "bibliotheque");
  });

  it("l'ancienne grille reste disponible (interrupteur)", () => {
    const { container } = render(<VillageDessine batiments={vues()} passages={[]} onOuvrir={vi.fn()} affichage="grille" />);
    expect(container.querySelector(".kk-vd-grille")).not.toBeNull();
    expect(screen.queryByTestId("village-scene")).toBeNull();
    expect(screen.getAllByRole("button", { name: /étape 2 sur 4/ })).toHaveLength(11);
  });
});
