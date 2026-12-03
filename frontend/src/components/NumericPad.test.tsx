import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { NumericPad } from "./NumericPad";

describe("NumericPad (pave numerique unique)", () => {
  it("pave principal : 10 chiffres, Effacer a gauche, Valider a droite", () => {
    const onDigit = vi.fn();
    const onDelete = vi.fn();
    const onValidate = vi.fn();
    const { container } = render(<NumericPad onDigit={onDigit} onDelete={onDelete} onValidate={onValidate} />);
    const keys = [...container.querySelectorAll("button")].map((b) => b.getAttribute("aria-label"));
    expect(keys).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9", "Effacer", "0", "Valider"]);
    fireEvent.click(screen.getByLabelText("7"));
    fireEvent.click(screen.getByLabelText("0"));
    fireEvent.click(screen.getByLabelText("Effacer"));
    fireEvent.click(screen.getByLabelText("Valider"));
    expect(onDigit.mock.calls).toEqual([["7"], ["0"]]);
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onValidate).toHaveBeenCalledTimes(1);
  });

  it("Valider desactive tant que la reponse est incomplete", () => {
    const onValidate = vi.fn();
    render(<NumericPad onDigit={() => {}} onDelete={() => {}} onValidate={onValidate} canValidate={false} />);
    const v = screen.getByLabelText("Valider");
    expect(v).toBeDisabled();
    fireEvent.click(v);
    expect(onValidate).not.toHaveBeenCalled();
  });

  it("mini-pave : case vide, 0, Effacer (meme ordre qu'avant)", () => {
    const { container } = render(<NumericPad size="mini" onDigit={() => {}} onDelete={() => {}} />);
    const pad = container.querySelector(".kk-pad")!;
    expect(pad.classList.contains("kk-pad--mini")).toBe(true);
    expect(pad.children).toHaveLength(12);
    expect(pad.children[9].tagName).toBe("SPAN");
    expect(pad.children[11].getAttribute("aria-label")).toBe("Effacer");
  });

  it("touche supplementaire (virgule) en bas a gauche", () => {
    const onPress = vi.fn();
    render(<NumericPad size="mini" onDigit={() => {}} onDelete={() => {}} extraKey={{ label: ",", ariaLabel: "virgule", onPress }} />);
    fireEvent.click(screen.getByLabelText("virgule"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
