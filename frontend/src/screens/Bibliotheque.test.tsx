// Bibliotheque : chaque histoire a SA couverture illustree (60 images, une par
// texte, manifeste couvertures.json) ; plus aucun pictogramme devine (papillon
// pour le Corbeau...) ni image repetee. Sans image : repli aplat + initiale
// (teste dans components/biblio/biblio.test.ts).
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Bibliotheque } from "./Bibliotheque";
import { BIBLIOTHEQUE } from "../domain/francais/bibliotheque";

describe("Bibliotheque : couvertures", () => {
  it("chaque carte affiche sa propre illustration, titre en texte alternatif, chargement paresseux", () => {
    window.localStorage.clear();
    const { container } = render(<Bibliotheque onExit={() => {}} />);
    expect(container.querySelector('img[src^="/img/emoji/"]')).toBeNull();
    const imgs = [...container.querySelectorAll<HTMLImageElement>(".kk-biblio-carte__cover img")];
    expect(imgs).toHaveLength(BIBLIOTHEQUE.length);
    const srcs = imgs.map((i) => i.getAttribute("src"));
    expect(new Set(srcs).size).toBe(BIBLIOTHEQUE.length); // aucune image repetee
    for (const img of imgs) {
      expect(img.getAttribute("loading")).toBe("lazy");
      expect(img.getAttribute("src")).toMatch(/^\/biblio\/couvertures\/[a-z0-9-]+\.webp$/);
    }
    const carte = screen.getByRole("button", { name: /Le Corbeau et le Renard/ });
    const corbeau = BIBLIOTHEQUE.find((t) => t.titre === "Le Corbeau et le Renard");
    const img = carte.querySelector("img");
    expect(img?.getAttribute("src")).toBe(`/biblio/couvertures/${corbeau?.id}.webp`);
    expect(img?.getAttribute("alt")).toBe("Le Corbeau et le Renard");
    expect(carte.querySelector(".kk-biblio-carte__initiale")).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Bibliothèque" })).toBeInTheDocument();
  });
});
