import { describe, it, expect } from "vitest";
import { percentual, statusContrato, distribuicaoFaixas } from "@/lib/visao-contrato-vidas";

describe("Visão do Contrato de Vidas", () => {
  it("calcula percentual de titulares com uma casa", () => {
    expect(percentual(5102, 12486)).toBe(40.9);
    expect(percentual(1, 0)).toBeNull();
  });
  it("suspenso há 30 dias ou mais é crítico", () => {
    const s = statusContrato({ contrato_suspenso: true, data_suspensao: "2026-11-01" }, new Date(2026, 11, 1));
    expect(s.rotulo).toBe("Contrato suspenso");
    expect(s.dias).toBe(30);
    expect(s.nivel).toBe("critico");
  });
  it("faixa não informada fica por último", () => {
    const d = distribuicaoFaixas([{ FAIXA_ETARIA: "" }, { FAIXA_ETARIA: "19 a 23" }, { FAIXA_ETARIA: "0 a 18" }]);
    expect(d.map((x) => x.faixa)).toEqual(["0 a 18", "19 a 23", "Não informado"]);
  });
});
