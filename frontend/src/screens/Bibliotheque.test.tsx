// Bibliotheque (audit final B2) : sans illustration, la couverture est un aplat
// + initiale ; plus aucun pictogramme devine (papillon pour le Corbeau...).
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Bibliotheque } from "./Bibliotheque";

describe("Bibliotheque : couvertures", () => {
  it("aucune image d'emoji ; la carte du Corbeau montre l'initiale C", () => {
    window.localStorage.clear();
    const { container } = render(<Bibliotheque onExit={() => {}} />);
    expect(container.querySelector('img[src^="/img/emoji/"]')).toBeNull();
    const carte = screen.getByRole("button", { name: /Le Corbeau et le Renard/ });
    expect(carte.querySelector(".kk-biblio-carte__initiale")?.textContent).toBe("C");
    expect(screen.getByRole("heading", { level: 1, name: "Bibliothèque" })).toBeInTheDocument();
  });
});
