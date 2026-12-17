import { describe, expect, it } from "vitest";
import { contarResumo, deveCarregarPorEmpresa, devePausarAnimacoesArquivos } from "./arquivos-desempenho";

describe("arquivos-desempenho", () => {
  it("soma arquivos, lançamentos retroativos e parcelas de aporte de outras competências", () => {
    const m = contarResumo(
      [{ empresa_id: "A", categoria: "Mensalidade", total: 3 }, { empresa_id: "A", categoria: "Aporte", total: 1 }],
      [{ empresa_id: "A" }, { empresa_id: "B" }],
      [{ arquivo: { empresa_id: "A", categoria: "Aporte", competencia: "2026-01", status: "ativo" },
         parcelas: [{ competencia: "2026-01" }, { competencia: "2026-02" }, { competencia: "2026-03" }] }],
    );
    expect(m.get("A")?.get("Mensalidade")).toBe(3);
    expect(m.get("A")?.get("Aporte")).toBe(3);
    expect(m.get("A")?.get("Retroativo")).toBe(1);
    expect(m.get("B")?.get("Retroativo")).toBe(1);
  });
  it("ignora aporte de arquivo inativo", () => {
    const m = contarResumo([], [], [{ arquivo: { empresa_id: "A", categoria: "Aporte", competencia: "x", status: "excluido" }, parcelas: [{ competencia: "y" }] }]);
    expect(m.size).toBe(0);
  });
  it("só se aplica ao perfil Financeiro", () => {
    expect(deveCarregarPorEmpresa(false)).toBe(false);
    expect(devePausarAnimacoesArquivos(false)).toBe(false);
    expect(deveCarregarPorEmpresa(true)).toBe(true);
    expect(devePausarAnimacoesArquivos(true)).toBe(true);
  });
});
