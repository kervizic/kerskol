import { describe, it, expect } from "vitest";
import { cn } from "@/lib/utils";

describe("cn", () => {
  it("assemble les classes et ignore les valeurs fausses", () => {
    expect(cn("kk-btn", false && "x", undefined, { "kk-btn--big": true, cache: false })).toBe("kk-btn kk-btn--big");
  });

  it("resout les conflits Tailwind : la derniere classe gagne", () => {
    expect(cn("p-2 bg-primary", "p-4")).toBe("bg-primary p-4");
  });

  it("garde les classes maison kk-* intactes", () => {
    expect(cn("kk-card", "rounded-kk", "text-kk-text-2")).toBe("kk-card rounded-kk text-kk-text-2");
  });
});

describe("cn - roles typographiques @fluid", () => {
  it("ne confond pas un role de taille avec une couleur de texte", () => {
    expect(cn("text-body", "text-muted-foreground")).toBe("text-body text-muted-foreground");
  });

  it("deux roles de taille : le dernier gagne", () => {
    expect(cn("text-body", "text-caption")).toBe("text-caption");
  });
});
