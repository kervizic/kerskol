// Correctif 2 (retours de Manu sur iPhone, exercice « mot poli / pas poli ») :
// apres « Valider », l'ecran de correction garde le CHOIX de l'enfant, marque
// chaque item juste ✓ / faux ✗ et montre la bonne reponse ; l'explication est
// lue a voix haute quand son son existe.

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import QuestionnerLeMonde from "./QuestionnerLeMonde";
import { LecteurEcranContext, type LecteurEcran } from "@/lib/voix/LecteurEcran";
import { etatChoix, titreCorrection } from "./Correction";
import type { QmRender } from "../domain/qm/types";

const POLI: QmRender = {
  cle: "emc-res-pol-n2-b",
  format: "tri",
  consigne: "Classe chaque mot : mot poli, ou pas poli ?",
  options: ["merci", "s'il te plaît", "pardon", "tais-toi"],
  bins: ["mot poli", "pas poli"],
  attendu: "merci=mot poli;s'il te plaît=mot poli;pardon=mot poli;tais-toi=pas poli",
  explication: "Merci, s'il te plaît et pardon sont des mots polis. « Tais-toi » fait de la peine.",
} as QmRender;

const QCM: QmRender = {
  cle: "emc-res-pol-n3-a",
  format: "qcm",
  consigne: "Sans le vouloir, tu bouscules quelqu'un dans la cour. Que dis-tu ?",
  options: ["pardon", "c'est pas moi", "tant pis pour toi"],
  attendu: "pardon",
  explication: "On dit pardon quand on bouscule quelqu'un, même sans le faire exprès.",
} as QmRender;

function ligne(mot: string): HTMLElement {
  const el = screen.getByText(mot, { selector: ".kk-qm__triitem, .kk-qm__triitem *" }).closest(".kk-qm__trirow");
  if (!el) throw new Error(`ligne ${mot} introuvable`);
  return el as HTMLElement;
}

function classer(mot: string, cat: string) {
  fireEvent.click(within(ligne(mot)).getByRole("button", { name: new RegExp(`^${cat}`) }));
}

function lecteurFactice(sons: Set<string>): LecteurEcran & { lireCorrection: ReturnType<typeof vi.fn> } {
  return {
    disponible: true,
    proseJouable: (t: string) => sons.has(t),
    lire: vi.fn(),
    lireCorrection: vi.fn(),
  };
}

describe("Ecran de correction - tri « mot poli / pas poli »", () => {
  it("1 erreur : garde les choix, marque juste/faux, montre la bonne reponse", async () => {
    const onSoumettre = vi.fn().mockResolvedValue({ correct: false });
    render(<QuestionnerLeMonde item={POLI} onSoumettre={onSoumettre} onContinuer={vi.fn()} />);
    classer("merci", "mot poli");
    classer("s'il te plaît", "mot poli");
    classer("pardon", "mot poli");
    classer("tais-toi", "mot poli"); // l'erreur
    fireEvent.click(screen.getByRole("button", { name: /Valider/ }));
    await waitFor(() => expect(screen.getByText(/Tu as 3 bonnes réponses sur 4/)).toBeInTheDocument());

    // Ligne fausse : le choix de l'enfant reste visible et marque ✗...
    const faux = ligne("tais-toi");
    expect(faux.className).toContain("kk-qm__trirow--faux");
    const choisi = within(faux).getByRole("button", { name: /^mot poli/ });
    expect(choisi).toHaveAttribute("aria-pressed", "true");
    expect(choisi.className).toContain("kk-choix--faux");
    // ...la bonne reponse est mise en evidence avec « c'était : … ».
    expect(within(faux).getByRole("button", { name: /^pas poli/ }).className).toContain("kk-choix--attendu");
    expect(within(faux).getByText(/c'était :/)).toHaveTextContent("c'était : pas poli");
    expect(within(faux).getByText("faux")).toBeInTheDocument(); // pastille (texte, pas couleur seule)

    // Lignes justes : choix garde et marque ✓, pas de « c'était ».
    const juste = ligne("merci");
    expect(juste.className).toContain("kk-qm__trirow--juste");
    expect(within(juste).getByRole("button", { name: /^mot poli/ }).className).toContain("kk-choix--juste");
    expect(within(juste).queryByText(/c'était/)).toBeNull();
    expect(screen.getAllByText(/c'était :/)).toHaveLength(1);

    // Explication toujours affichee.
    expect(screen.getByText(POLI.explication)).toBeInTheDocument();
  });

  it("tout juste : le dit simplement", async () => {
    const onSoumettre = vi.fn().mockResolvedValue({ correct: true });
    render(<QuestionnerLeMonde item={POLI} onSoumettre={onSoumettre} onContinuer={vi.fn()} />);
    classer("merci", "mot poli");
    classer("s'il te plaît", "mot poli");
    classer("pardon", "mot poli");
    classer("tais-toi", "pas poli");
    fireEvent.click(screen.getByRole("button", { name: /Valider/ }));
    await waitFor(() => expect(screen.getByText("Bravo ! Tout est juste.")).toBeInTheDocument());
    expect(screen.queryByText(/c'était/)).toBeNull();
    expect(document.querySelectorAll(".kk-choix--juste")).toHaveLength(4);
  });
});

describe("Ecran de correction - QCM a une reponse", () => {
  it("le choix faux reste visible (✗ ta réponse) et la bonne reponse est marquee", async () => {
    render(<QuestionnerLeMonde item={QCM} onSoumettre={vi.fn().mockResolvedValue({ correct: false })} onContinuer={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "c'est pas moi" }));
    fireEvent.click(screen.getByRole("button", { name: /Valider/ }));
    await waitFor(() => expect(screen.getByText(/Regarde la bonne réponse/)).toBeInTheDocument());
    const faux = screen.getByRole("button", { name: /c'est pas moi/ });
    expect(faux.className).toContain("kk-choix--faux");
    expect(within(faux).getByText("ta réponse")).toBeInTheDocument();
    const bon = screen.getByRole("button", { name: /^pardon/ });
    expect(bon.className).toContain("kk-choix--attendu");
    expect(within(bon).getByText("bonne réponse")).toBeInTheDocument();
  });
});

describe("Voix de la correction", () => {
  it("l'explication declenche la lecture a la correction", async () => {
    const lecteur = lecteurFactice(new Set([QCM.explication]));
    render(
      <LecteurEcranContext.Provider value={lecteur}>
        <QuestionnerLeMonde item={QCM} onSoumettre={vi.fn().mockResolvedValue({ correct: true })} onContinuer={vi.fn()} />
      </LecteurEcranContext.Provider>,
    );
    expect(lecteur.lireCorrection).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "pardon" }));
    fireEvent.click(screen.getByRole("button", { name: /Valider/ }));
    await waitFor(() => expect(lecteur.lireCorrection).toHaveBeenCalledTimes(1));
    expect(lecteur.lireCorrection).toHaveBeenCalledWith(QCM.explication);
  });

  it("petit haut-parleur par item seulement si le son existe", () => {
    const lecteur = lecteurFactice(new Set(["merci", "pardon"]));
    render(
      <LecteurEcranContext.Provider value={lecteur}>
        <QuestionnerLeMonde item={POLI} onSoumettre={vi.fn()} onContinuer={vi.fn()} />
      </LecteurEcranContext.Provider>,
    );
    expect(screen.getAllByRole("button", { name: /^Écouter/ })).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Écouter : merci" }));
    expect(lecteur.lire).toHaveBeenCalledWith("merci");
    expect(screen.queryByRole("button", { name: "Écouter : tais-toi" })).toBeNull();
  });
});

describe("Logique pure", () => {
  it("etatChoix", () => {
    expect(etatChoix(true, true, false)).toBe("choisi");
    expect(etatChoix(true, false, true)).toBe("faux");
    expect(etatChoix(false, true, true)).toBe("attendu");
    expect(etatChoix(true, true, true)).toBe("juste");
    expect(etatChoix(false, false, true)).toBe("neutre");
  });
  it("titreCorrection accorde au nombre d'items", () => {
    expect(titreCorrection({ correct: false, justes: 1, total: 4 })).toMatch(/^Tu as 1 bonne réponse sur 4/);
    expect(titreCorrection({ correct: true, justes: 4, total: 4 })).toBe("Bravo ! Tout est juste.");
    expect(titreCorrection({ correct: true })).toBe("Bravo ! C'est la bonne réponse.");
  });
});
