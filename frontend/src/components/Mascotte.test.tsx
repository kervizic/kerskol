// <Mascotte> : WebP en 2 tailles + PNG de secours, alt descriptif ou vide.
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Mascotte } from "./Mascotte";

describe("Mascotte (rendu)", () => {
  it("rend une <picture> WebP 256/512 avec PNG de secours et un alt francais", () => {
    const { container } = render(<Mascotte expression="coucou" taille={88} />);
    const img = screen.getByRole("img", { name: /hermine/i });
    expect(img).toHaveAttribute("src", "/img/mascotte/hermine-ballon-coucou-256.png");
    expect(img).toHaveAttribute("width", "88");
    const source = container.querySelector("source");
    expect(source).toHaveAttribute("type", "image/webp");
    expect(source?.getAttribute("srcset")).toContain("hermine-ballon-coucou-256.webp 256w");
    expect(source?.getAttribute("srcset")).toContain("hermine-ballon-coucou-512.webp 512w");
  });

  it("decorative : alt vide (le texte voisin porte le message)", () => {
    const { container } = render(<Mascotte expression="joie" decorative />);
    expect(container.querySelector("img")).toHaveAttribute("alt", "");
  });

  it("grande taille : PNG de secours en 512", () => {
    const { container } = render(<Mascotte expression="bravo" taille={160} />);
    expect(container.querySelector("img")?.getAttribute("src")).toBe("/img/mascotte/hermine-bravo-512.png");
  });
});
