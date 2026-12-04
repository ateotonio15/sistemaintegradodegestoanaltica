import { describe, it, expect } from "vitest";
import { feriadoEm, feriadosDoAno, aplicarMarcaExcecao, MARCA_EXCECAO_FERIADO } from "@/modules/saude-empresas/lib/feriados";
import { psaMesPermitido } from "@/modules/saude-empresas/lib/psa-meses";

describe("feriados do calendário de ações", () => {
  it("PSA permite novembro e dezembro de 2027 sem liberar outros meses", () => {
    expect(psaMesPermitido(new Date(2027, 10, 1))).toBe(true);
    expect(psaMesPermitido(new Date(2027, 11, 1))).toBe(true);
    expect(psaMesPermitido(new Date(2027, 9, 1))).toBe(false);
    expect(psaMesPermitido(new Date(2027, 0, 1))).toBe(false);
  });
  it("PSA 2027 inclui os feriados de novembro e dezembro e as abrangências de AM/Manaus", () => {
    expect(feriadosDoAno(2027).filter((f) => f.date.getMonth() === 10).map((f) => f.date.getDate())).toEqual([2, 15, 20]);
    expect(feriadoEm(new Date(2027, 11, 25))?.tipo).toBe("Nacional");
    expect(feriadoEm(new Date(2027, 11, 8))?.tipo).toBe("Municipal");
    expect(feriadoEm(new Date(2027, 8, 5))?.tipo).toBe("Estadual");
    expect(feriadoEm(new Date(2027, 9, 24))?.tipo).toBe("Municipal");
  });
  it("datas móveis de 2027", () => {
    expect(feriadoEm(new Date(2027, 2, 26))?.nome).toBe("Sexta-feira Santa");
    expect(feriadoEm(new Date(2027, 4, 27))?.nome).toBe("Corpus Christi");
  });
  it("feriados de Manaus/AM com abrangência", () => {
    expect(feriadoEm(new Date(2030, 8, 5))?.tipo).toBe("Estadual");
    expect(feriadoEm(new Date(2030, 9, 24))?.tipo).toBe("Municipal");
    expect(feriadoEm(new Date(2030, 11, 8))?.tipo).toBe("Municipal");
    expect(feriadosDoAno(2031).filter((f) => f.tipo === "Nacional").length).toBe(12);
  });
  it("marca de exceção só quando há feriado", () => {
    expect(aplicarMarcaExcecao("obs", true)).toBe(`${MARCA_EXCECAO_FERIADO}\nobs`);
    expect(aplicarMarcaExcecao(`${MARCA_EXCECAO_FERIADO}\nobs`, false)).toBe("obs");
  });
});
