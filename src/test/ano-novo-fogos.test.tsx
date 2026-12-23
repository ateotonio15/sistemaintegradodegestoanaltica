import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { FogosAnoNovo } from "@/components/natal/DecoracaoNatal";
import { tempoFogosNaHora, proximaViradaDaHora } from "@/lib/ano-novo-fogos";

afterEach(() => { cleanup(); vi.useRealTimers(); });
describe("fogos discretos por hora", () => {
  it("aparece na virada e sai após oito segundos, voltando somente na próxima hora", () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 26, 9, 59, 59));
    render(<FogosAnoNovo />);
    expect(screen.queryByTestId("fogos-hora")).toBeNull();
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByTestId("fogos-hora")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(8000));
    expect(screen.queryByTestId("fogos-hora")).toBeNull();
    act(() => vi.advanceTimersByTime(3_592_000));
    expect(screen.getByTestId("fogos-hora")).toBeInTheDocument();
  });
  it("navegar fora da virada não dispara fogos", () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 26, 10, 37));
    const view = render(<FogosAnoNovo />);
    view.unmount(); render(<FogosAnoNovo />);
    expect(screen.queryByTestId("fogos-hora")).toBeNull();
  });
  it("usa o horário local e encerra a janela exatamente em oito segundos", () => {
    expect(tempoFogosNaHora(new Date(2026, 11, 26, 10, 0, 7, 999))).toBe(7999);
    expect(tempoFogosNaHora(new Date(2026, 11, 26, 10, 0, 8))).toBeNull();
    expect(proximaViradaDaHora(new Date(2026, 11, 31, 23, 59, 59))).toBe(1000);
  });
});