import { describe, expect, it } from "vitest";
import { movimentacaoPorVencimento } from "@/lib/empresa-vencimento-corte";

describe("Vencimento e movimentação conforme tabela", () => {
  it.each([
    [5, "20-25", 25], [10, "25-30", 30], [15, "01-05", 5],
    [20, "05-10", 10], [25, "10-15", 15], [30, "15-20", 20],
  ] as const)("vencimento %i define período %s e corte %i", (dia, periodo, corte) => {
    expect(movimentacaoPorVencimento(dia, "Fechada", "EMPRESARIAL"))
      .toEqual({ periodo_movimentacao: periodo });
    expect(movimentacaoPorVencimento(dia, "Diária", "EMPRESARIAL"))
      .toEqual({ data_corte: corte });
  });
  it("preserva os dias não informados e o corte específico das administradoras", () => {
    expect(movimentacaoPorVencimento(12, "Diária", "EMPRESARIAL")).toEqual({});
    expect(movimentacaoPorVencimento("", "Fechada", "EMPRESARIAL")).toEqual({});
    expect(movimentacaoPorVencimento(10, "Diária", "ADMINISTRADORA")).toEqual({});
  });
  it("Outro permite particularidade mesmo em um vencimento da tabela", () => {
    expect(movimentacaoPorVencimento(10, "Diária", "EMPRESARIAL", true)).toEqual({});
    expect(movimentacaoPorVencimento(10, "Fechada", "EMPRESARIAL", true)).toEqual({});
  });
});