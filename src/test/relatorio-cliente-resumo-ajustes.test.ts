import { describe, it, expect } from "vitest";
import ExcelJS from "exceljs";
import { analisarExcelFinanceiroPorCnpj } from "@/lib/excel-analysis-utils";

async function planilha(comAjustesNoResumo: boolean) {
  const wb = new ExcelJS.Workbook();
  const rel = wb.addWorksheet("RELATORIO BENEFICIARIOS ");
  rel.addRow(["Pagador", "CD_PAGADOR", "Modulo", "Tipo Cobranca", "Valor"]);
  rel.addRow(["EMPRESA X", "12424020000179", "MASTER EXECUTIVO", "Mensalidade", 304]);
  rel.addRow(["EMPRESA X", "12424020000179", "MASTER EXECUTIVO", "Mensalidade", 304]);
  const res = wb.addWorksheet("RESUMO EMPRESA");
  res.addRow(["Empresa/Módulo", "Qtd", "Mensalidade", "Valor"]);
  res.addRow(["EMPRESA X 12.424.020/0001-79"]);
  res.addRow(["MASTER EXECUTIVO", 2, 304, 608]);
  if (comAjustesNoResumo) {
    res.addRow(["Inclusões", null, null, 100]);
    res.addRow(["Exclusões", null, null, -50]);
  }
  res.addRow([null, 2, "Total Geral", comAjustesNoResumo ? 658 : 608]);
  return (await wb.xlsx.writeBuffer()) as ArrayBuffer;
}

describe("inclusões e exclusões lançadas só na aba RESUMO", () => {
  it("lê inclusões e exclusões da RESUMO", async () => {
    const [r] = await analisarExcelFinanceiroPorCnpj(await planilha(true));
    expect(r.inclusoes.total).toBeCloseTo(100);
    expect(r.exclusoes?.total).toBeCloseTo(-50);
  });
  it("sem ajustes na RESUMO continua lendo a relação de beneficiários", async () => {
    const [r] = await analisarExcelFinanceiroPorCnpj(await planilha(false));
    expect(r.apartamento.beneficiarios + r.enfermaria.beneficiarios).toBe(2);
    expect(r.totalDeclaradoExcel).toBeCloseTo(608);
  });
});
