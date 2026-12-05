import { describe, expect, it } from "vitest";
import {
  cleSansEspaceMilliers,
  clipPourTexte,
  urlPourTexte,
  type VoixManifest,
} from "./manifest";

const manifest = (clips: Record<string, string>): VoixManifest =>
  ({
    voice: "v",
    format: "mp3",
    clips: Object.fromEntries(
      Object.entries(clips).map(([id, text]) => [
        id,
        { text, ms: 1000, cat: "enonce" },
      ]),
    ),
    keys: {},
  }) as unknown as VoixManifest;

describe("recherche prose tolerante aux espaces de milliers (05/12)", () => {
  it("supprime seulement l'espace entre un chiffre et un groupe de 3 chiffres", () => {
    expect(cleSansEspaceMilliers("1 000 m. 5 km = 5 000 m.")).toBe(
      "1000 m. 5 km = 5000 m.",
    );
    expect(cleSansEspaceMilliers("1 000 000")).toBe("1000000");
    expect(cleSansEspaceMilliers("5 fois 12 et 3 1234")).toBe(
      "5 fois 12 et 3 1234",
    );
  });

  it("retrouve le clip partage par « 1 000 » et « 1000 » (meme texte prononce)", () => {
    const m = manifest({ abc: "1 km = 1000 m. 5 km = 5000 m." });
    expect(clipPourTexte(m, "1 km = 1 000 m. 5 km = 5 000 m.")).toBe("abc");
    expect(urlPourTexte(m, "1 km = 1000 m. 5 km = 5000 m.")).toMatch(
      /\/v\/abc\.mp3$/,
    );
    const m2 = manifest({ def: "1 km = 1 000 m." });
    expect(clipPourTexte(m2, "1 km = 1000 m.")).toBe("def");
  });

  it("la correspondance exacte reste prioritaire", () => {
    const m = manifest({
      exact: "Il a 1 000 billes.",
      autre: "Il a 1000 billes.",
    });
    expect(clipPourTexte(m, "Il a 1 000 billes.")).toBe("exact");
    expect(clipPourTexte(m, "Il a 1000 billes.")).toBe("autre");
    expect(clipPourTexte(m, "Il a 999 billes.")).toBeNull();
  });
});
