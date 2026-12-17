import { describe, expect, it } from "vitest";
import { participaMovimentacao, permiteCompetenciaMovimentacao } from "@/lib/movimentacao-primeira-competencia";

describe("primeira movimentação do Cartório 3 Ofício (2548)", () => {
  const empresa = { status_implantacao: "ativo", primeira_competencia_financeira: "2026-11" };

  it("não exibe outubro: implantação 10/10 após corte 05", () => {
    expect(permiteCompetenciaMovimentacao(empresa, "2026-10")).toBe(false);
  });

  it("permite novembro, primeira competência válida", () => {
    expect(permiteCompetenciaMovimentacao(empresa, "2026-11")).toBe(true);
  });

  it("mantém meses anteriores ocultos após ativação", () => {
    expect(permiteCompetenciaMovimentacao({ ...empresa, status_implantacao: "aguardando_primeiro_fechamento" }, "2026-10")).toBe(false);
    expect(permiteCompetenciaMovimentacao(empresa, "2026-10")).toBe(false);
  });

  it("preserva empresas antigas sem primeira competência", () => {
    expect(permiteCompetenciaMovimentacao({ status_implantacao: "ativo" }, "2026-10")).toBe(true);
    expect(permiteCompetenciaMovimentacao({ status_implantacao: "aguardando_primeiro_fechamento" }, "2026-10")).toBe(false);
  });
});

describe("contratos suspensos na movimentação mensal", () => {
  it("inclui AXES 120 suspensa em dezembro enquanto ativa", () => {
    expect(participaMovimentacao({ status_empresa: "Ativa", contrato_suspenso: true, status_implantacao: "ativo" }, "2026-12")).toBe(true);
  });

  it("retira o contrato apenas quando desligado", () => {
    expect(participaMovimentacao({ status_empresa: "Inativa", contrato_suspenso: true }, "2026-12")).toBe(false);
    expect(participaMovimentacao({ status_empresa: "Inativa", contrato_suspenso: false }, "2026-12")).toBe(false);
  });

  it("preserva a primeira competência também para suspensos", () => {
    expect(participaMovimentacao({ status_empresa: "Ativa", contrato_suspenso: true, primeira_competencia_financeira: "2027-01" }, "2026-12")).toBe(false);
  });
});