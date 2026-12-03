// Socle @fluid (phase 2 de la refonte UI) : le provider racine monte l'app,
// expose la taille par defaut et les ressorts restent ordonnes.
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { FluidProvider } from "@/lib/fluid-provider";
import { useSizeVariant } from "@/lib/size-context";
import { spring } from "@/lib/springs";

function TailleCourante() {
  return <span>taille:{useSizeVariant()}</span>;
}

describe("FluidProvider", () => {
  it("rend ses enfants avec la taille par defaut", () => {
    render(
      <FluidProvider>
        <TailleCourante />
      </FluidProvider>,
    );
    expect(screen.getByText("taille:default")).toBeInTheDocument();
  });

  it("transmet une taille compacte a toute la region", () => {
    render(
      <FluidProvider size="compact">
        <TailleCourante />
      </FluidProvider>,
    );
    expect(screen.getByText("taille:compact")).toBeInTheDocument();
  });
});

describe("ressorts @fluid", () => {
  it("3 vitesses croissantes, chaque sortie plus rapide que son entree", () => {
    expect(spring.fast.duration).toBeLessThan(spring.moderate.duration);
    expect(spring.moderate.duration).toBeLessThan(spring.slow.duration);
    for (const tier of [spring.fast, spring.moderate, spring.slow]) {
      expect(tier.exit.duration).toBeLessThan(tier.duration);
    }
  });
});
