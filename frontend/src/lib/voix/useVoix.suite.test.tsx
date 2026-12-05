// Correctif 2 : lecture a la suite (consigne + mots a classer + explication)
// avec les SEULS sons du manifeste, deverrouillage au premier geste (iPhone).
// Le lecteur audio est remplace par des espions : on verifie CE QUI SERAIT joue.

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import type { VoixManifest } from "./manifest";

const joues: string[][] = [];

vi.mock("./player", async (orig) => {
  const vrai = await orig<typeof import("./player")>();
  return {
    ...vrai,
    playItems: vi.fn(async (items: { url: string }[]) => {
      joues.push(items.map((i) => i.url));
    }),
    playUrls: vi.fn(async (urls: string[]) => {
      joues.push(urls);
    }),
  };
});
vi.mock("./audioEngine", () => ({
  jouerBriques: vi.fn(async (urls: string[]) => {
    joues.push(urls);
  }),
  stopSequence: vi.fn(),
  webAudioDisponible: () => false,
  deverrouillerWebAudio: vi.fn(),
}));

const MANIFEST: VoixManifest = {
  voice: "test",
  clips: {
    c1: { text: "Classe chaque mot : mot poli, ou pas poli ?" },
    c2: { text: "merci" },
    c3: { text: "pardon" },
    c4: { text: "Merci, s'il te plaît et pardon sont des mots polis." },
  },
  keys: { "txt:1": "c1", "txt:2": "c2", "txt:3": "c3", "txt:4": "c4" },
} as unknown as VoixManifest;

vi.mock("./manifest", async (orig) => {
  const vrai = await orig<typeof import("./manifest")>();
  return { ...vrai, chargerManifest: vi.fn(async () => MANIFEST), chargerAlignement: vi.fn(async () => null) };
});

import { useVoix } from "./useVoix";
import { deverrouillerAudio } from "./player";

const PROFIL = { id: "p-test", lecture_auto: true };

async function monter() {
  const h = renderHook(() => useVoix(PROFIL));
  await waitFor(() => expect(h.result.current.disponible).toBe(true));
  return h;
}

describe("useVoix - lecture a la suite avec les sons existants", () => {
  beforeEach(() => {
    joues.length = 0;
    localStorage.clear();
  });

  it("lecture auto en attente puis jouee au premier geste (iPhone)", async () => {
    // Doit tourner EN PREMIER : une lecture manuelle (autres tests) vaut geste
    // et deverrouille l'audio pour tout le module.
    const { result } = await monter();
    act(() => {
      result.current.direSuite(["Classe chaque mot : mot poli, ou pas poli ?", "merci"], { auto: true });
    });
    expect(joues).toHaveLength(0); // pas de geste : Safari refuserait
    act(() => deverrouillerAudio());
    expect(joues).toEqual([["/audio/test/c1.mp3", "/audio/test/c2.mp3"]]);
  });

  it("lit consigne puis chaque mot qui a un son ; saute ceux sans son", async () => {
    const { result } = await monter();
    act(() => {
      result.current.direSuite(["Classe chaque mot : mot poli, ou pas poli ?", "merci", "s'il te plaît", "pardon", "tais-toi"]);
    });
    expect(joues).toHaveLength(1);
    expect(joues[0]).toEqual(["/audio/test/c1.mp3", "/audio/test/c2.mp3", "/audio/test/c3.mp3"]);
  });

  it("aucun son joue pour un texte absent du manifeste", async () => {
    const { result } = await monter();
    let lu = true;
    act(() => {
      lu = result.current.direProse("« Tais-toi » fait de la peine.");
      result.current.direSuite(["tais-toi", "s'il te plaît"]);
    });
    expect(lu).toBe(false);
    expect(joues).toHaveLength(0);
    expect(result.current.proseJouable("tais-toi")).toBe(false);
    expect(result.current.proseJouable("merci")).toBe(true);
  });

  it("l'explication est lue quand son son existe", async () => {
    const { result } = await monter();
    let lu = false;
    act(() => {
      lu = result.current.direProse("Merci, s'il te plaît et pardon sont des mots polis.");
    });
    expect(lu).toBe(true);
    expect(joues).toEqual([["/audio/test/c4.mp3"]]);
  });

});
