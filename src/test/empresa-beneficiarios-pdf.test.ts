import { describe, expect, it } from "vitest";
import { extrairModulosUltimaPagina, quantidadesPorAcomodacao, textoPorLinhasPdf } from "@/lib/empresa-beneficiarios-pdf";

const pagina = `CONTRATO : 2550
Total de Dependentes: 1332
Total de Beneficiario Titular: 866
Total: 2198
Módulos:
Coletivo Empresarial Master 2198
Impresso em: 05/11/2026 12:30:53 Página 185`;

describe("beneficiários da última página do PDF", () => {
  it("une nome e quantidade com o deslocamento do PDF real, sem juntar linhas vizinhas", () => {
    const item = (str: string, x: number, y: number) => ({ str, transform: [1, 0, 0, 1, x, y] });
    const texto = textoPorLinhasPdf([
      item("Módulos:", 216, 665.76), item("Coletivo Empresarial Master", 220, 643.14),
      item("2198", 479, 646.76), item("Total:", 216, 678.76), item("2198", 389, 678.76),
    ]);
    expect(texto).toBe("Total: 2198\nMódulos:\nColetivo Empresarial Master 2198");
  });
  it("usa o módulo do resumo real, não soma titulares e dependentes novamente", () => {
    const resumo = extrairModulosUltimaPagina(pagina, "2550");
    expect(resumo).toEqual({ modulos: [{ nome: "Coletivo Empresarial Master", quantidade: 2198 }], impressoEm: "05/11/2026 12:30:53" });
    expect(quantidadesPorAcomodacao(resumo, "19 - Coletivo Empresarial Master", "16 - Master Executivo")).toEqual({ enfermaria: 2198, apartamento: null });
  });
  it("a coluna escolhida define acomodação, sem adivinhar pelo nome", () => {
    const resumo = extrairModulosUltimaPagina(pagina, 2550);
    expect(quantidadesPorAcomodacao(resumo, "16 - Master Executivo", "19 - Coletivo Empresarial Master")).toEqual({ enfermaria: null, apartamento: 2198 });
  });
  it("preserva zero explícito e separa os dois módulos", () => {
    const resumo = extrairModulosUltimaPagina(pagina.replace("Coletivo Empresarial Master 2198", "Coletivo Empresarial Master 2.198\nMaster Executivo 0"), 2550);
    expect(quantidadesPorAcomodacao(resumo, "Coletivo Empresarial Master", "Master Executivo")).toEqual({ enfermaria: 2198, apartamento: 0 });
  });
  it("não distribui uma quantidade entre planos iguais nas duas acomodações", () => {
    expect(quantidadesPorAcomodacao(extrairModulosUltimaPagina(pagina, 2550), "19 - Coletivo Empresarial Master", "19 - Coletivo Empresarial Master")).toEqual({ enfermaria: null, apartamento: null });
  });
  it("recusa a última página de outro contrato", () => {
    expect(() => extrairModulosUltimaPagina(pagina, 255)).toThrow("não pertence");
  });
  it("não usa o total geral quando falta a seção de módulos", () => {
    expect(() => extrairModulosUltimaPagina("CONTRATO : 2550\nTotal: 2198", 2550)).toThrow("não apresenta quantidades");
  });
  it("recusa um resumo parcial ou divergente", () => {
    expect(() => extrairModulosUltimaPagina(pagina.replace("Master 2198", "Master 2000"), 2550)).toThrow("não conferem");
    expect(() => extrairModulosUltimaPagina(pagina.replace("Master 2198", "Master"), 2550)).toThrow("Não foi possível");
  });
});