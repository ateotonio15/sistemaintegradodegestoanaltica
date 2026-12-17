import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { criarExcelPortal } from "./portal-relatorio-excel";

describe("Excel de empresas via portal", () => {
  it("separa responsáveis, ordena empresas e soma só vidas identificadas, preservando zero", () => {
    const wb = criarExcelPortal([
      { nome: "Maria", portal: 3, sem: 2, listaPortal: ["Zeta", "Alfa", "Beta"] },
      { nome: "Vivian", portal: 1, sem: 0, listaPortal: ["Outra"] },
      { nome: "Sem portal", portal: 0, sem: 1, listaPortal: [] },
    ], (n) => ({ Alfa: 10, Beta: 0, Outra: 7 })[n]);
    expect(wb.SheetNames).toEqual(["Resumo", "Maria", "Vivian"]);
    expect(XLSX.utils.sheet_to_json(wb.Sheets.Maria, { header: 1 }).slice(4)).toEqual([
      ["Alfa", 10], ["Beta", 0], ["Zeta", "Não identificado"], ["Total de vidas identificadas", 10],
    ]);
    expect(wb.Sheets.Maria.B8.f).toBe("SUM(B5:B7)");
    expect(wb.Sheets.Vivian.B6.v).toBe(7);
    expect(wb.Sheets.Resumo.D5.v).toBe(7);
  });

  it("mantém nomes de abas válidos e únicos mesmo com responsáveis homônimos", () => {
    const wb = criarExcelPortal(["Resumo", "Resumo", "Nome / muito longo [responsável]: do Portal"].map((nome) => (
      { nome, portal: 1, sem: 0, listaPortal: ["Empresa"] }
    )), () => 1);
    expect(new Set(wb.SheetNames).size).toBe(4);
    expect(wb.SheetNames.every((n) => n.length <= 31 && !/[\\/?*\[\]:]/.test(n))).toBe(true);
    const bytes = XLSX.write(wb, { type: "array", bookType: "xlsx" });
    expect(XLSX.read(bytes).SheetNames).toEqual(wb.SheetNames);
  });
});