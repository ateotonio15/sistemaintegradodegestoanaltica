import { describe, expect, it } from "vitest";
import { montarDocumentoExportacao, moverItem } from "@/modules/saude-empresas/lib/programacao-exportacao";
import type { ProgramacaoAnualItem } from "@/modules/saude-empresas/lib/programacao-anual";

const item = (secao: "gestantes" | "campanhas", mes: number, ano = 2026): ProgramacaoAnualItem => ({
  id: `${ano}-${secao}-${mes}`, ano, secao, mes, titulo: "", tema: `${secao} ${mes}`, descricao: "",
  cor_nome: "Rosa", cor_hex: "#ec4899", versao: 1, atualizado_por: null, atualizado_por_nome: null, created_at: "", updated_at: "",
});
const dados = [item("campanhas", 2), item("gestantes", 1), item("campanhas", 1), item("campanhas", 1, 2027)];

describe("exportação da Programação Anual", () => {
  it("exporta somente a seção escolhida, do ano selecionado, em ordem de mês", () => {
    const doc = montarDocumentoExportacao(dados, "campanhas", 2026);
    expect(doc.itens.map((i) => i.chave)).toEqual(["2026-campanhas-1", "2026-campanhas-2"]);
    expect(montarDocumentoExportacao(dados, "gestantes", 2026).itens).toHaveLength(1);
  });
  it("permite reordenar os meses", () => {
    expect(moverItem(["a", "b", "c"], 2, -1)).toEqual(["a", "c", "b"]);
  });
});
