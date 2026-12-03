import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Globe } from "lucide-react";
import { ParcoursListe } from "./ParcoursListe";

const CH = [
  { cle: "a", theme: "Moyen Âge", titre: "Le château", personnage: "Jehan" },
  { cle: "b", theme: "Moyen Âge", titre: "La cathédrale", personnage: "Marie" },
  { cle: "c", theme: "Temps modernes", titre: "Le navire", personnage: "Pierre" },
];

describe("ParcoursListe", () => {
  it("chapitres cliquables, repère « Terminé », regroupement par thème", () => {
    const onOuvrir = vi.fn();
    render(
      <ParcoursListe titre="Parcours" icone={Globe} intro="Choisis" chapitres={CH} onOuvrir={onOuvrir} onExit={() => {}}
        estFait={(c) => c.cle === "a"} parTheme />,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Moyen Âge" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Temps modernes" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Le château.*Terminé/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Le navire/ }));
    expect(onOuvrir).toHaveBeenCalledWith(CH[2]);
  });

  it("retour au village et état vide explicatif", () => {
    const onExit = vi.fn();
    render(<ParcoursListe titre="Parcours" icone={Globe} intro="Choisis" chapitres={[]} onOuvrir={() => {}} onExit={onExit} />);
    expect(screen.getByText(/pas encore de chapitre/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retour à mon village" }));
    expect(onExit).toHaveBeenCalled();
  });
});
