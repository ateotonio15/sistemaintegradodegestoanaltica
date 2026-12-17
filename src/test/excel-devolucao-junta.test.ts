import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { analisarExcelFinanceiroPorCnpj, analisarExcelFinanceiroPorPagador } from "@/lib/excel-analysis-utils";
import { somarTotalFaturamento } from "@/lib/faturamento-totais";
import { gerarHistoricoTexto } from "@/lib/historico-utils";

async function planilha(extra: unknown[][] = []) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("RELATORIO BENEFICIARIOS");
  ws.addRow(["Pagador", "CD_PAGADOR", "Módulo", "Tipo Cobrança", "Valor"]);
  for (let i = 0; i < 2547; i++) ws.addRow(["GREE ELECTRIC APPLIANCES DO BRASIL", "03519135000156", "Enfermaria", "Mensalidade", 234.30]);
  ws.addRow(["GREE ELECTRIC APPLIANCES DO BRASIL", "03519135000000", "", "Devolução", -103180]);
  extra.forEach(r => ws.addRow(r));
  return (await wb.xlsx.writeBuffer()) as ArrayBuffer;
}

describe("devolução no mesmo faturamento", () => {
  it("soma mensalidade e devolução da GREE em um pagador, sem duplicar o crédito", async () => {
    const blocos = await analisarExcelFinanceiroPorCnpj(await planilha());
    expect(blocos).toHaveLength(1);
    const b = blocos[0];
    expect(b.cnpj).toBe("03519135000156");
    expect(b.enfermaria).toEqual({ beneficiarios: 2547, mensalidade: 234.30, total: 596762.10 });
    expect(b.devolucoes).toEqual({ quantidade: 1, total: -103180 });
    expect(b.totalDeclaradoExcel).toBe(493582.10);
    expect(somarTotalFaturamento(b)).toBe(493582.10);
  });
  it("consulta individual e histórico da mensalidade incluem a devolução", async () => {
    const b = await analisarExcelFinanceiroPorPagador(await planilha(), { cnpj: "03519135000156" });
    expect(b.devolucoes?.total).toBe(-103180);
    for (const tipoAnalise of ["normal", "faixa_etaria"]) {
      const t = gerarHistoricoTexto([{ ...b, pagador: "GREE ELECTRIC APPLIANCES DO BRASIL" }], { competenciaLabel: "Dezembro/2026", dataVencimento: "10/12/2026", incluirDda: true, tipoAnalise });
      expect(t).toContain("Devolução: (103.180,00)");
      expect(t).toContain("596.762,10");
    }
  });
  it("não mistura dois CNPJs identificados de mesmo nome nem atribui crédito ambíguo", async () => {
    const blocos = await analisarExcelFinanceiroPorCnpj(await planilha([["GREE ELECTRIC APPLIANCES DO BRASIL", "03519135000237", "Enfermaria", "Mensalidade", 100]]));
    expect(blocos).toHaveLength(3);
    expect(blocos.filter(b => b.cnpj).every(b => !b.devolucoes)).toBe(true);
    const orfao = blocos.find(b => !b.cnpj)!;
    expect(orfao.devolucoes?.total).toBe(-103180);
    expect(orfao.avisos.join(" ")).toContain("Ambiguidade");
    expect(blocos.reduce((s, b) => s + somarTotalFaturamento(b), 0)).toBeCloseTo(493682.10);
  });
  it("linhas sem CNPJ de nomes diferentes não são misturadas", async () => {
    const blocos = await analisarExcelFinanceiroPorCnpj(await planilha([["OUTRA EMPRESA", "", "", "Devolução", -50]]));
    expect(blocos).toHaveLength(2);
    expect(blocos.find(b => b.nome === "OUTRA EMPRESA")?.devolucoes?.total).toBe(-50);
    expect(blocos.find(b => b.cnpj)?.devolucoes?.total).toBe(-103180);
  });
});