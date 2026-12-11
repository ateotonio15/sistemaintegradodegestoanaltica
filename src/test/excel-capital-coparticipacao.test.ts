import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { analisarExcelFinanceiroPorCnpj, analisarExcelFinanceiroPorPagador } from "@/lib/excel-analysis-utils";

// Valores agregados da planilha Capital/Dezembro2026, sem dados pessoais.
const pagadores = [
  ["BONARDA", "39152758000180", 20, 34, 477.87],
  ["BRITAMAZON", "07059909000164", 24, 22, 905.05],
  ["CAP 50", "38199700000120", 1, 0, 0],
  ["CAP 70", "41536609000167", 13, 1, 42.40],
  ["CAP 80", "41536142000155", 40, 41, 650.90],
  ["CAP 90", "42544470000166", 14, 27, 421.72],
  ["CONCRETEIRA", "12606900000166", 9, 5, 169.60],
  ["CONSTRUTORA CAPITAL SA", "04307088000140", 78, 60, 1388.73],
  ["MORAR MAIS", "22032294000176", 47, 157, 2167.48],
  ["SAUVIGNON", "34558953000191", 6, 11, 317.93],
  ["SEMILLON", "56438319000158", 21, 56, 740.81],
  ["SETA", "04962339000120", 6, 6, 148.40],
  ["SIMOIS", "12639672000120", 16, 7, 190.13],
] as const;
async function planilha(comCopart: boolean) {
  const wb = new ExcelJS.Workbook();
  const rel = wb.addWorksheet("RELATORIO BENEFICIARIOS");
  rel.addRow(["Pagador", "CNPJ", "Plano", "Tipo Cobrança", "Valor"]);
  for (const [nome, cnpj, qtd] of pagadores) {
    for (let i = 0; i < qtd; i++) rel.addRow([nome, cnpj, "Gold - Enfermaria CE", "Mensalidade", 331.24]);
    if (nome === "CAP 90" || nome === "SEMILLON") rel.addRow([nome, cnpj, "Gold - Enfermaria CE", "Inclusão", 220.83]);
  }
  const res = wb.addWorksheet("RESUMO");
  res.addRow([null, "Soma de QTD", "Soma de Valor"]);
  res.addRow(["Total Geral", 297, 98157.46]);
  if (comCopart) {
    res.addRow([null, "Soma de Qtd", "Soma de Valor"]);
    res.addRow(["Coparticipação - Empresarial", 427, 7621.02]);
    for (const [nome, , , qtd, total] of pagadores) if (qtd) res.addRow([`PJ - ${nome}`, qtd, total]);
    res.addRow(["Total Geral", 427, 7621.02]);
  }
  return (await wb.xlsx.writeBuffer()) as ArrayBuffer;
}
describe("mensalidades e coparticipação em abas separadas", () => {
  it("preserva todos os 13 pagadores e as 295 mensalidades", async () => {
    const blocos = await analisarExcelFinanceiroPorCnpj(await planilha(true));
    expect(blocos).toHaveLength(13);
    expect(blocos.reduce((s, b) => s + b.enfermaria.beneficiarios, 0)).toBe(295);
    expect(blocos.reduce((s, b) => s + b.enfermaria.total, 0)).toBeCloseTo(97715.80);
    expect(blocos.reduce((s, b) => s + b.inclusoes.total, 0)).toBeCloseTo(441.66);
    for (const [, cnpj, qtd] of pagadores) expect(blocos.find(b => b.cnpj === cnpj)?.enfermaria.beneficiarios).toBe(qtd);
  });
  it("atribui as 427 coparticipações aos respectivos pagadores sem somar o subtotal", async () => {
    const blocos = await analisarExcelFinanceiroPorCnpj(await planilha(true));
    expect(blocos.reduce((s, b) => s + (b.coparticipacao?.quantidade ?? 0), 0)).toBe(427);
    expect(blocos.reduce((s, b) => s + (b.coparticipacao?.total ?? 0), 0)).toBeCloseTo(7621.02);
    for (const [, cnpj, , qtd, total] of pagadores) {
      const b = blocos.find(b => b.cnpj === cnpj)!;
      expect(b.coparticipacao?.total ?? 0).toBeCloseTo(total);
      expect(b.coparticipacao?.quantidade ?? 0).toBe(qtd);
    }
  });
  it("a consulta individual também inclui coparticipação", async () => {
    const b = await analisarExcelFinanceiroPorPagador(await planilha(true), { cnpj: "04307088000140" });
    expect(b.enfermaria.beneficiarios).toBe(78);
    expect(b.coparticipacao?.total).toBeCloseTo(1388.73);
  });
  it("não inventa coparticipação quando a planilha não declara essa categoria", async () => {
    const blocos = await analisarExcelFinanceiroPorCnpj(await planilha(false));
    expect(blocos.every(b => !b.coparticipacao)).toBe(true);
    expect(blocos).toHaveLength(13);
  });
});
