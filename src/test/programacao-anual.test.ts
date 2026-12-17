import { describe, expect, it } from "vitest";
import {
  diferencasHistoricoProgramacao, itensProgramacaoAlterados, validarItensProgramacao,
  type ProgramacaoAnualItem,
} from "@/modules/saude-empresas/lib/programacao-anual";

const item = (overrides: Partial<ProgramacaoAnualItem> = {}): ProgramacaoAnualItem => ({
  id: "00000000-0000-0000-0000-000000000001",
  ano: 2026,
  secao: "campanhas",
  mes: 1,
  titulo: "",
  tema: "Saúde Mental",
  descricao: "",
  cor_nome: "Branco",
  cor_hex: "#f8fafc",
  versao: 1,
  atualizado_por: null,
  atualizado_por_nome: null,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
  ...overrides,
});

describe("edição da Programação Anual", () => {
  it("envia somente o mês alterado e conserva a versão lida no início", () => {
    const base = [item(), item({ id: "00000000-0000-0000-0000-000000000002", mes: 2, versao: 7 })];
    const rascunho = [item(), item({ id: "00000000-0000-0000-0000-000000000002", mes: 2, versao: 99, tema: "  Novo tema  ", cor_hex: "#A1B2C3" })];
    expect(itensProgramacaoAlterados(base, rascunho)).toEqual([{
      id: "00000000-0000-0000-0000-000000000002",
      versao: 7,
      titulo: "",
      tema: "Novo tema",
      descricao: "",
      cor_nome: "Branco",
      cor_hex: "#a1b2c3",
    }]);
    expect(base[1].tema).toBe("Saúde Mental");
    expect(base[1].versao).toBe(7);
  });

  it("não gera salvamento quando os campos editáveis permanecem iguais", () => {
    const base = [item()];
    expect(itensProgramacaoAlterados(base, [{ ...base[0], versao: 2 }])).toEqual([]);
  });

  it("exige uma cor hexadecimal individual válida", () => {
    const [alteracao] = itensProgramacaoAlterados([item()], [item({ cor_hex: "vermelho" })]);
    expect(validarItensProgramacao([alteracao])).toContain("#16a34a");
    expect(validarItensProgramacao([{ ...alteracao, cor_hex: "#dc2626" }])).toBeNull();
  });

  it("mostra no histórico os valores anterior e atual do tema e da cor", () => {
    expect(diferencasHistoricoProgramacao(
      { tema: "Saúde Mental", cor_hex: "#f8fafc" },
      { tema: "Saúde Mental", cor_hex: "#dc2626" },
    )).toEqual([{ campo: "cor_hex", rotulo: "Cor", antes: "#f8fafc", depois: "#dc2626" }]);
  });
});
