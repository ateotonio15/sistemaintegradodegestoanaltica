import { describe, expect, it } from "vitest";
import {
  mesclarFaixasDoAnexo,
  normalizarFaixasEtarias,
  selecionarPaginasTabela,
  valoresDiretosAusentes,
} from "@/lib/anexo1-faixas";

const exemplo = {
  enfermaria: [
    { ini: 0, fim: 18, centavos: 22083 },
    { ini: 19, fim: 23, centavos: 29150 },
    { ini: 24, fim: 28, centavos: 33522 },
    { ini: 29, fim: 33, centavos: 37545 },
    { ini: 34, fim: 38, centavos: 41299 },
    { ini: 39, fim: 43, centavos: 46668 },
    { ini: 44, fim: 48, centavos: 56935 },
    { ini: 49, fim: 53, centavos: 79139 },
    { ini: 54, fim: 58, centavos: 107630 },
    { ini: 59, fim: 999, centavos: 132385 },
  ],
  apartamento: [
    { ini: 0, fim: 18, centavos: 30916 },
  ],
};

describe("faixas etárias do Anexo I", () => {
  it("aciona a busca da tabela somente quando os dois valores diretos estão vazios", () => {
    expect(valoresDiretosAusentes({ valor_enfermaria_reais: null, valor_apartamento_reais: null })).toBe(true);
    expect(valoresDiretosAusentes({ valor_enfermaria_reais: 220.83, valor_apartamento_reais: null })).toBe(false);
  });

  it("preserva os dez valores de enfermaria do exemplo, inclusive 59 ou mais", () => {
    const faixas = normalizarFaixasEtarias(exemplo);
    expect(faixas?.enfermaria).toHaveLength(10);
    expect(faixas?.enfermaria[0]).toEqual({ ini: 0, fim: 18, centavos: 22083 });
    expect(faixas?.enfermaria[9]).toEqual({ ini: 59, fim: 999, centavos: 132385 });
  });

  it("usa a tabela da imagem sem apagar os dados e valores diretos já extraídos", () => {
    const base = { nome: "IGREJA DE DEUS", valor_enfermaria_reais: null, faixas_etarias: null };
    const resultado = mesclarFaixasDoAnexo(base, { faixas_etarias: exemplo });
    expect(resultado.nome).toBe("IGREJA DE DEUS");
    expect(resultado.valor_enfermaria_reais).toBeNull();
    expect(resultado.faixas_etarias).toEqual(exemplo);
    expect(base.faixas_etarias).toBeNull();
  });

  it("descarta faixas fora do padrão em vez de inventar valores", () => {
    expect(normalizarFaixasEtarias({ enfermaria: [{ ini: 60, fim: 70, centavos: 10000 }] })).toBeNull();
  });

  it("localiza a página da Tabela de Adesão", () => {
    expect(selecionarPaginasTabela(["Planos Apartamento e Planos Enfermaria", "TABELA DE ADESÃO — Faixa Etária"])).toEqual([1]);
  });

  it("inclui a página seguinte quando o título da tabela existe só na imagem", () => {
    expect(selecionarPaginasTabela([
      "Faixa Etária Planos Apartamento Planos Enfermaria",
      "As taxas foram calculadas conforme quadro acima",
    ])).toEqual([0, 1]);
  });
});
