import { describe, expect, it } from "vitest";
import {
  correspondeFiltroEmissao,
  EMISSAO_SEM_DIA,
  montarOpcoesFiltroEmissao,
} from "@/lib/financeiro-filtro-emissao";

describe("filtro de emissão do Financeiro", () => {
  it("mantém todas as linhas quando nenhum dia está selecionado", () => {
    expect(correspondeFiltroEmissao(1, [])).toBe(true);
    expect(correspondeFiltroEmissao(null, [])).toBe(true);
  });

  it("filtra somente os dias de emissão selecionados", () => {
    expect(correspondeFiltroEmissao(5, ["5", "20"])).toBe(true);
    expect(correspondeFiltroEmissao(20, ["5", "20"])).toBe(true);
    expect(correspondeFiltroEmissao(1, ["5", "20"])).toBe(false);
    expect(correspondeFiltroEmissao(null, ["5", "20"])).toBe(false);
  });

  it("permite consultar separadamente as linhas sem dia informado", () => {
    expect(correspondeFiltroEmissao(null, [EMISSAO_SEM_DIA])).toBe(true);
    expect(correspondeFiltroEmissao(undefined, [EMISSAO_SEM_DIA])).toBe(true);
    expect(correspondeFiltroEmissao(5, [EMISSAO_SEM_DIA])).toBe(false);
  });

  it("ordena os dias e coloca Não informado por último", () => {
    expect(montarOpcoesFiltroEmissao([20, null, 5, 20, 1])).toEqual([
      { value: "1", label: "Dia 01" },
      { value: "5", label: "Dia 05" },
      { value: "20", label: "Dia 20" },
      { value: EMISSAO_SEM_DIA, label: "Não informado" },
    ]);
  });
});
