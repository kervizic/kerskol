// Hierarchie de lecture des exercices (correctif du 05/12 : « les réponses sont
// disproportionnées par rapport à la question ») : l'ENONCE de chaque type
// d'exercice porte la classe commune kk-enonce (tokens --kk-enonce-*), les
// choix sont des kk-qcm__opt (tokens --kk-choix-*), et la taille des choix
// reste toujours sous celle de l'enonce.

import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import QuestionnerLeMonde from "./QuestionnerLeMonde";
import Grammaire from "./Grammaire";
import Comprehension from "./Comprehension";
import RemiseEnOrdre from "./RemiseEnOrdre";
import { BANQUE_EMC } from "../domain/emc";
import { BANQUE_GRAMMAIRE } from "../domain/francais/grammaire";
import { BANQUE_COMPREHENSION } from "../domain/francais/comprehension";
import { CLASSE_ENONCE, CLASSE_ENONCE_PHRASE, classeEnonce } from "../lib/enonce";

const nop = vi.fn().mockResolvedValue(null);

function attendEnonce(texte: string) {
  const el = screen.getByText(texte, { selector: "p, div" });
  expect(el.classList.contains("kk-enonce")).toBe(true);
  expect(el.classList.contains("kk-enonce--phrase")).toBe(true);
  expect(el.classList.contains("kk-lead")).toBe(false);
}

describe("énoncé : classe commune dans tous les types d'exercice", () => {
  it("Vivre ensemble (QCM) : la question de la capture de Manu", () => {
    const item = BANQUE_EMC.find((x) => x.cle === "emc-res-dif-n1-a")!;
    render(<QuestionnerLeMonde item={item} onSoumettre={nop} onContinuer={() => {}} />);
    attendEnonce("Un nouvel élève ne parle pas encore bien français. Que fais-tu ?");
    for (const o of item.options ?? []) {
      expect(screen.getByRole("button", { name: o }).classList.contains("kk-qcm__opt")).toBe(true);
    }
  });

  it("grammaire (QCM)", () => {
    const item = BANQUE_GRAMMAIRE.find((x) => x.format === "qcm")!;
    render(<Grammaire item={item} onSoumettre={nop} onContinuer={() => {}} />);
    attendEnonce(item.consigne);
  });

  it("lecture / compréhension", () => {
    const item = BANQUE_COMPREHENSION.find((x) => x.format === "qcm")!;
    render(<Comprehension item={{ ...item, preuve: "" }} indice={null} onSoumettre={nop} onContinuer={() => {}} />);
    attendEnonce(item.consigne);
  });

  it("remettre dans l'ordre", () => {
    const consigne = "Remets l'histoire dans l'ordre.";
    render(
      <RemiseEnOrdre cle="t" consigne={consigne} labels={["a", "b"]} explication="" onSoumettre={nop} onContinuer={() => {}} />,
    );
    attendEnonce(consigne);
  });
});

describe("classeEnonce : un seul système calcul / phrase", () => {
  it("expression courte -> taille calcul", () => {
    expect(classeEnonce("La moitié de 16 = ?")).toBe(CLASSE_ENONCE);
    expect(classeEnonce("Il manque combien à 46 pour faire 50 ?")).toBe(CLASSE_ENONCE);
  });
  it("problème rédigé ou plusieurs phrases -> taille phrase", () => {
    expect(classeEnonce("Il y a 6 bocaux. Chaque bocal contient 5 crayons. Combien de crayons ?")).toBe(
      CLASSE_ENONCE_PHRASE,
    );
    expect(classeEnonce("Lou partage 21 cailloux entre 3 amis, à parts égales. Combien chacun ?")).toBe(
      CLASSE_ENONCE_PHRASE,
    );
  });
});

describe("tokens CSS : les choix restent plus petits que l'énoncé", () => {
  const css = readFileSync(resolve(process.cwd(), "src/styles/app.css"), "utf8");
  const clamp = (nom: string) => {
    const m = css.match(new RegExp(`${nom}:\\s*clamp\\(([\\d.]+)rem,[^,]+,\\s*([\\d.]+)rem\\)`));
    expect(m, nom).not.toBeNull();
    return { min: Number(m![1]), max: Number(m![2]) };
  };
  it("--kk-choix-fs (max) < --kk-enonce-fs (min)", () => {
    expect(clamp("--kk-choix-fs").max).toBeLessThan(clamp("--kk-enonce-fs").min);
  });
  it("les choix utilisent les tokens, l'énoncé phrase aussi", () => {
    expect(css).toMatch(/\.kk-qcm__opt \{[^}]*font-size: var\(--kk-choix-fs\)/);
    expect(css).toMatch(/\.kk-enonce--phrase \{[^}]*font-size: var\(--kk-enonce-fs\)/);
  });
});
