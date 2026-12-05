// Code enfant (audit final A4) : libelle visible + indication du nombre de
// chiffres, mise a jour pendant la saisie.
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

vi.mock("../lib/api", () => ({
  validerLienEnfant: vi.fn(),
  refuserLienEnfant: vi.fn(),
}));

import { LinkCode } from "./LinkCode";

describe("LinkCode", () => {
  it("libelle visible relie au champ et aide « 3 chiffres »", () => {
    sessionStorage.clear();
    render(<LinkCode onValidated={() => {}} onRefused={() => {}} />);
    const champ = screen.getByLabelText("Le code à 3 chiffres");
    expect(champ).toHaveAttribute("inputmode", "numeric");
    expect(screen.getByText("Par exemple : 427")).toBeInTheDocument();
    fireEvent.change(champ, { target: { value: "4a2" } });
    expect(champ).toHaveValue("42");
    expect(screen.getByText("Encore 1 chiffre")).toBeInTheDocument();
    fireEvent.change(champ, { target: { value: "427" } });
    expect(screen.getByText("C'est bon, tu peux valider.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Valider" })).toBeEnabled();
  });
});
