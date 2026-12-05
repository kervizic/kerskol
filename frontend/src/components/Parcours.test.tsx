import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import Parcours from "./Parcours";
import { chapitreParCle } from "../domain/histoire/parcours";
import { chapitreGeoParCle } from "../domain/geographie/parcours";

const chapitre = chapitreParCle("moyen_age")!;

function renderParcours() {
  const onSoumettre = vi.fn().mockResolvedValue({ correct: true });
  const onPlacerFrise = vi.fn().mockResolvedValue({ correct: true });
  const onTermine = vi.fn();
  render(
    <Parcours
      chapitre={chapitre}
      frisePlacees={[]}
      onSoumettre={onSoumettre}
      onPlacerFrise={onPlacerFrise}
      onTermine={onTermine}
    />,
  );
  return { onSoumettre, onPlacerFrise, onTermine };
}

describe("Parcours — étapes", () => {
  it("démarre sur le récit (témoin + document + bouton)", () => {
    renderParcours();
    expect(screen.getByText(/Raconté par/)).toBeInTheDocument();
    expect(screen.getByText(chapitre.document.legende)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Commencer les questions/ })).toBeInTheDocument();
  });

  it("passe aux questions, propose « Revoir le récit » et soumet au serveur", async () => {
    const { onSoumettre } = renderParcours();
    fireEvent.click(screen.getByRole("button", { name: /Commencer les questions/ }));

    expect(screen.getByText(/Question 1 \/ 4/)).toBeInTheDocument();
    const revoir = screen.getByRole("button", { name: /Revoir le récit/ });
    expect(revoir).toBeInTheDocument();

    // La première question (qcm) propose la bonne réponse.
    fireEvent.click(screen.getByRole("button", { name: "la seigneurie" }));
    fireEvent.click(screen.getByRole("button", { name: /Valider/ }));
    await waitFor(() => expect(onSoumettre).toHaveBeenCalledWith("pa-moy-q1", "la seigneurie"));
  });

  it("chapitre géo (sans frise) : l'étape frise est masquée", () => {
    const chGeo = chapitreGeoParCle("geo_nourrir")!;
    render(
      <Parcours chapitre={chGeo} frisePlacees={[]} onSoumettre={vi.fn().mockResolvedValue({ correct: true })}
        onPlacerFrise={vi.fn().mockResolvedValue({ correct: true })} onTermine={vi.fn()} />,
    );
    // Les étapes affichées ne contiennent PAS « Ma frise ».
    expect(screen.queryByText(/Ma frise/)).not.toBeInTheDocument();
    expect(screen.getByText(/3\. Je retiens/)).toBeInTheDocument();
  });

  it("« Revoir le récit » réaffiche le récit pendant les questions", () => {
    renderParcours();
    fireEvent.click(screen.getByRole("button", { name: /Commencer les questions/ }));
    // Avant de cliquer : le récit n'est pas affiché pendant les questions.
    expect(screen.queryByText(/Raconté par/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Revoir le récit/ }));
    // Après : le récit (témoin) est réaffiché dans le panneau.
    expect(screen.getByText(/Raconté par/)).toBeInTheDocument();
  });
});

describe("creditDocument (audit final C2)", () => {
  it("« Schéma Kerskol » pour nos schémas, sinon nature · auteur · date", async () => {
    const { creditDocument } = await import("./Parcours");
    expect(creditDocument({ nature: "schéma", auteur: "Kerskol (schéma fait maison)", date: "aujourd'hui" })).toBe("Schéma Kerskol");
    expect(creditDocument({ nature: "gravure", auteur: "Anonyme", date: "XVIe siècle" })).toBe("gravure · Anonyme · XVIe siècle");
  });
});
