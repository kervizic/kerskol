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
});
