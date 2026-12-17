import { describe, expect, it } from "vitest";
import { estadoTriagens } from "@/modules/saude-empresas/lib/triagens-disponibilidade";

describe("disponibilidade do relatório de triagens", () => {
  it("não trata os 49 atendidos da CORPRINT como zero quando os detalhes não estão acessíveis", () => {
    expect(estadoTriagens(49, 0, false, false)).toBe("indisponivel");
  });
  it("permite o relatório com os 49 registros carregados", () => {
    expect(estadoTriagens(49, 49, false, false)).toBe("disponivel");
  });
  it("diferencia uma ação realmente vazia", () => {
    expect(estadoTriagens(0, 0, false, false)).toBe("disponivel");
  });
  it("aguarda o carregamento antes de avaliar o acesso", () => {
    expect(estadoTriagens(49, 0, true, false)).toBe("carregando");
  });
  it("não transforma falha de consulta em relatório vazio", () => {
    expect(estadoTriagens(49, 0, false, true)).toBe("erro");
  });
});