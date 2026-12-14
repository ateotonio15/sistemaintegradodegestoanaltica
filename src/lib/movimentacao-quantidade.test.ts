import { describe, expect, it } from "vitest";
import { contarInclusoesVigencia, entradasConsolidadasContrato } from "./movimentacao-quantidade";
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
});
