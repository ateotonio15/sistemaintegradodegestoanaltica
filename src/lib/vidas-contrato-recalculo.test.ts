import { describe, it, expect, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/services/portalEmpresaRelatorios", () => ({ gerarRelatorioPortal: vi.fn() }));
import { calcularVidasContrato, RelatorioVidasAusente } from "./vidas-contrato-recalculo";

const v = (c: string, adesao: string | null = null) => ({ chave: c, cpf: c, nome: null, adesao });
const mes = (vidas: ReturnType<typeof v>[]) => ({ encontrados: vidas.length ? 1 : 0, vidas, nomes: vidas.length ? ["vidas.xlsx"] : [] });
const contrato = { id: "e1", codigo_contrato: "8006" };

describe("recálculo de vidas (individual e em lote)", () => {
  it("mês anterior compara com o mês seguinte, calcula reativações e não usa o relatório de hoje", async () => {
    const meses: Record<string, any> = {
      "2026-10": mes([v("1"), v("2"), v("3")]),
      "2026-11": mes([v("2"), v("3"), v("4", "2026-11-05"), v("5", "2025-03-01")]),
    };
    const lerAtualizado = vi.fn();
    const r = await calcularVidasContrato(contrato, "2026-10", { mesAtual: "2026-12", lerMes: async (_e, m) => meses[m] ?? mes([]), lerAtualizado });
    expect(r?.mesBase).toBe("2026-11");
    expect(r?.res.entradas.map((x) => x.chave)).toEqual(["4"]);
    expect(r?.res.reativacoes.map((x) => x.chave)).toEqual(["5"]);
    expect(r?.res.saidas.map((x) => x.chave)).toEqual(["1"]);
    expect(lerAtualizado).not.toHaveBeenCalled();
  });
  it("sem relatório do mês ou do mês seguinte, avisa em vez de gravar zeros", async () => {
    const semMes = calcularVidasContrato(contrato, "2026-10", { mesAtual: "2026-12", lerMes: async () => mes([]) });
    await expect(semMes).rejects.toBeInstanceOf(RelatorioVidasAusente);
    const semSeguinte = calcularVidasContrato(contrato, "2026-10", { mesAtual: "2026-12", lerMes: async (_e, m) => (m === "2026-10" ? mes([v("1")]) : mes([])) });
    await expect(semSeguinte).rejects.toBeInstanceOf(RelatorioVidasAusente);
  });
  it("mês corrente usa o relatório de hoje, e fica sem resultado quando ele não pode ser gerado", async () => {
    const lerMes = async () => mes([v("1")]);
    const lerAtualizado = vi.fn(async () => ({ vidas: [v("1"), v("2", "2026-12-02")], nome: "hoje.xlsx" }));
    const r = await calcularVidasContrato(contrato, "2026-12", { mesAtual: "2026-12", lerMes, lerAtualizado });
    expect(r?.mesBase).toBeNull();
    expect(r?.res.entradas.map((x) => x.chave)).toEqual(["2"]);
    expect(await calcularVidasContrato(contrato, "2026-12", { mesAtual: "2026-12", lerMes, lerAtualizado, usarAtualizado: false })).toBeNull();
  });
});
