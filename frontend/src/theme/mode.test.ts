// @vitest-environment jsdom
// Classe .dark synchronisee avec le mode effectif (composants @fluid / shadcn).
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { setMode, syncDarkClass, watchSystemScheme, subscribeMode } from "./mode";

type Listener = (e: { matches: boolean }) => void;

function fakeMatchMedia(initial: boolean) {
  const state = { matches: initial, listeners: new Set<Listener>() };
  const mq = {
    get matches() {
      return state.matches;
    },
    addEventListener: (_: string, f: Listener) => state.listeners.add(f),
    removeEventListener: (_: string, f: Listener) => state.listeners.delete(f),
  };
  vi.stubGlobal("matchMedia", () => mq);
  return {
    set(dark: boolean) {
      state.matches = dark;
      state.listeners.forEach((f) => f({ matches: dark }));
    },
    count: () => state.listeners.size,
  };
}

const html = () => document.documentElement;

describe("classe .dark", () => {
  beforeEach(() => {
    localStorage.clear();
    html().removeAttribute("data-theme");
    html().classList.remove("dark");
  });
  afterEach(() => vi.unstubAllGlobals());

  it("mode sombre explicite : data-theme et .dark poses", () => {
    fakeMatchMedia(false);
    setMode("dark");
    expect(html().getAttribute("data-theme")).toBe("dark");
    expect(html().classList.contains("dark")).toBe(true);
  });

  it("mode clair explicite : .dark retiree meme si l'OS est en sombre", () => {
    fakeMatchMedia(true);
    setMode("light");
    expect(html().classList.contains("dark")).toBe(false);
  });

  it("mode auto : suit la preference systeme", () => {
    fakeMatchMedia(true);
    setMode("auto");
    expect(html().hasAttribute("data-theme")).toBe(false);
    expect(html().classList.contains("dark")).toBe(true);
  });

  it("mode auto : un changement de l'OS resynchronise .dark et previent les abonnes", () => {
    const mq = fakeMatchMedia(false);
    setMode("auto");
    const abonne = vi.fn();
    const stopAbo = subscribeMode(abonne);
    const stop = watchSystemScheme();
    mq.set(true);
    expect(html().classList.contains("dark")).toBe(true);
    expect(abonne).toHaveBeenCalledTimes(1);
    mq.set(false);
    expect(html().classList.contains("dark")).toBe(false);
    stop();
    stopAbo();
    expect(mq.count()).toBe(0);
  });

  it("mode explicite : un changement de l'OS ne change rien", () => {
    const mq = fakeMatchMedia(false);
    setMode("light");
    const stop = watchSystemScheme();
    mq.set(true);
    expect(html().classList.contains("dark")).toBe(false);
    stop();
  });

  it("sans matchMedia (vieux navigateur) : pas d'erreur, clair par defaut", () => {
    vi.stubGlobal("matchMedia", undefined);
    expect(() => syncDarkClass("auto")).not.toThrow();
    expect(html().classList.contains("dark")).toBe(false);
    expect(() => watchSystemScheme()()).not.toThrow();
  });
});
