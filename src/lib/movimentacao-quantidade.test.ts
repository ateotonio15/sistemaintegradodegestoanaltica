import { describe, expect, it } from "vitest";
import { compararMeses, contarInclusoesVigencia, entradasConsolidadasContrato, mesAnterior } from "./movimentacao-quantidade";
describe("contagem de Administradoras na consulta mensal", () => {
  it("soma fechamento e vigência", () => expect(entradasConsolidadasContrato(4, 3)).toBe(7));
  it("preserva zero calculado", () => expect(entradasConsolidadasContrato(0, 0)).toBe(0));
  it("mostra vigência mesmo sem histórico de fechamento", () => expect(entradasConsolidadasContrato(undefined, 2)).toBe(2));
  it("separa empresas e competências e exclui divergências de adesão", () => {
    const rows = [
      { empresa_id: "a", status: "valida", movimentacoes: { mes_referencia: "2026-12" } },
      { empresa_id: "a", status: "divergencia_data_adesao", movimentacoes: { mes_referencia: "2026-12" } },
      { empresa_id: "a", status: null, movimentacoes: { mes_referencia: "2027-01" } },
      { empresa_id: "b", status: null, movimentacoes: { mes_referencia: "2026-12" } },
    ];
    expect([...contarInclusoesVigencia(rows, "2026-12")]).toEqual([["a", 1], ["b", 1]]);
  });
  it("compara dois meses: quem só está no mês seguinte entrou, quem só está no anterior saiu", () => {
    const r = compararMeses(new Set(["1", "2", "3"]), new Set(["2", "3", "4", "5"]));
    expect(r).toEqual({ totalAnterior: 3, totalAtual: 4, entradas: ["4", "5"], saidas: ["1"] });
  });
  it("não compara quando um dos meses não tem relatório", () => {
    expect(compararMeses(new Set(), new Set(["1"]))).toBeNull();
    expect(compararMeses(new Set(["1"]), new Set())).toBeNull();
  });
  it("volta um mês, inclusive na virada do ano", () => {
    expect(mesAnterior("2026-12")).toBe("2026-11");
    expect(mesAnterior("2027-01")).toBe("2026-12");
  });
});
