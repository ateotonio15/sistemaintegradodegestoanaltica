import { describe, it, expect } from "vitest";
import { periodoNatalino, contagemAteNatal, diaApagarLuzinhas, luzinhasCalendario } from "@/lib/natal";
import { diasParaNatal } from "@/components/natal/NatalLogin";
import { NatalLogin } from "@/components/natal/NatalLogin";
import { render, screen, cleanup } from "@testing-library/react";
import { vi, afterEach } from "vitest";
import { PiscaPiscaNatal, ArvoreNatal } from "@/components/natal/DecoracaoNatal";

describe("troca completa de decoração", () => {
  afterEach(() => { cleanup(); vi.useRealTimers(); });
  it("preserva Papai Noel, neve e luzinhas até 25/12", () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 25, 10));
    const { container } = render(<NatalLogin />);
    expect(container.querySelector(".natal-noel")).not.toBeNull();
    expect(container.querySelectorAll(".natal-floco")).toHaveLength(18);
    expect(container.querySelector(".natal-fio")).not.toBeNull();
  });
  it("26/12: substitui Natal por fogos e confetes, com mensagem de 2027", () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 26, 10));
    const { container } = render(<NatalLogin />);
    expect(container.querySelector(".natal-noel")).toBeNull();
    expect(container.querySelector(".natal-floco")).toBeNull();
    expect(container.querySelector(".natal-treno")).toBeNull();
    expect(container.querySelector(".natal-fio")).toBeNull();
    expect(container.querySelector(".ano-novo-confetes")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Abrir mensagem de Ano Novo" })).toHaveTextContent("2027");
  });
  it("06/01: menu e topo não mostram árvore nem luzinhas", () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2027, 0, 6, 10));
    const { container } = render(<><PiscaPiscaNatal /><ArvoreNatal /></>);
    expect(container.querySelector(".natal-fio")).toBeNull();
    expect(container.querySelector("svg")).not.toBeNull();
    expect(container.querySelector(".ano-novo-selo")).toHaveTextContent("2027");
  });
  it("07/01: remove a decoração da entrada", () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2027, 0, 7, 10));
    const { container } = render(<NatalLogin />);
    expect(container.childElementCount).toBe(0);
  });
});
describe("tema natalino", () => {
  it("as luzinhas apagam em 25 de dezembro", () => {
    expect(diaApagarLuzinhas(new Date(2026, 11, 25))).toBe(true);
    expect(diaApagarLuzinhas(new Date(2026, 11, 24))).toBe(false);
  });
  it("as luzinhas apagam em 30 de dezembro, sem mudar a data do Ano Novo", () => {
    expect(diaApagarLuzinhas(new Date(2026, 11, 30))).toBe(true);
    expect(diaApagarLuzinhas(new Date(2026, 11, 31))).toBe(false);
    expect(diaApagarLuzinhas(new Date(2026, 10, 30))).toBe(false);
    expect(contagemAteNatal(new Date(2026, 11, 30))?.dias).toBe(2);
  });
  it("ativo de 01/12 a 06/01", () => {
    expect(periodoNatalino(new Date(2026, 11, 1))).toBe(true);
    expect(periodoNatalino(new Date(2027, 0, 6))).toBe(true);
    expect(periodoNatalino(new Date(2027, 0, 7))).toBe(false);
    expect(periodoNatalino(new Date(2026, 10, 30))).toBe(false);
  });
  it("contagem até o Natal", () => {
    expect(diasParaNatal(new Date(2026, 11, 1))).toBe(24);
    expect(diasParaNatal(new Date(2026, 11, 25))).toBe(0);
    expect(diasParaNatal(new Date(2026, 11, 26))).toBeNull();
  });
});
import { periodoAnoNovo, anoNovo } from "@/lib/natal";
describe("luzinhas por dia de dezembro", () => {
  it("02/12: dias 1 e 2 apagados, dia 3 ainda aceso", () => {
    const luzes = luzinhasCalendario(new Date(2026, 11, 2));
    expect(luzes).toHaveLength(30);
    expect(luzes.filter(l => l.apagada).map(l => l.dia)).toEqual([1, 2]);
    expect(luzes[2].apagada).toBe(false);
  });
  it("25/12: apaga até o dia 25 sem remover posições", () => {
    const luzes = luzinhasCalendario(new Date(2026, 11, 25));
    expect(luzes.filter(l => l.apagada)).toHaveLength(25);
    expect(luzes[25].apagada).toBe(false);
    expect(luzes.filter(l => l.comemorativa).map(l => l.dia)).toEqual([25, 30]);
  });
  it("26/12: dia 25 permanece apagado e identificado", () => {
    const luzes = luzinhasCalendario(new Date(2026, 11, 26));
    expect(luzes[24]).toEqual({ dia: 25, apagada: true, comemorativa: true });
    expect(luzes.filter(l => l.apagada)).toHaveLength(26);
  });
  it("30/12: todas as 30 posições apagadas", () => {
    expect(luzinhasCalendario(new Date(2026, 11, 30)).filter(l => l.apagada)).toHaveLength(30);
  });
  it("depois do dia 30 e em janeiro, os marcos permanecem apagados e identificados", () => {
    for (const data of [new Date(2026, 11, 31), new Date(2027, 0, 2)]) {
      const luzes = luzinhasCalendario(data);
      expect(luzes.filter(l => l.apagada)).toHaveLength(30);
      expect(luzes.filter(l => l.comemorativa)).toEqual([
        { dia: 25, apagada: true, comemorativa: true },
        { dia: 30, apagada: true, comemorativa: true },
      ]);
    }
  });
});
describe("fase de Ano Novo", () => {
  it("de 26/12 a 06/01", () => {
    expect(periodoAnoNovo(new Date(2026, 11, 25))).toBe(false);
    expect(periodoAnoNovo(new Date(2026, 11, 26))).toBe(true);
    expect(periodoAnoNovo(new Date(2027, 0, 6))).toBe(true);
    expect(periodoAnoNovo(new Date(2027, 0, 7))).toBe(false);
  });
  it("ano que chega", () => {
    expect(anoNovo(new Date(2026, 11, 28))).toBe(2027);
    expect(anoNovo(new Date(2027, 0, 2))).toBe(2027);
  });
});
describe("contagem até o Natal (cartão)", () => {
  it("01/12 às 10h: faltam 24 dias, relógio marca 14h até a meia-noite", () => {
    const c = contagemAteNatal(new Date(2026, 11, 1, 10, 0, 0));
    expect(c?.evento).toBe("natal");
    expect(c?.dias).toBe(24);
    expect(c?.horas).toBe(14);
    expect(c?.minutos).toBe(0);
    expect(c?.segundos).toBe(0);
    expect(c?.ehHoje).toBe(false);
  });
  it("25/12: é o dia do Natal", () => {
    const c = contagemAteNatal(new Date(2026, 11, 25, 12, 0, 0));
    expect(c?.evento).toBe("natal");
    expect(c?.ehHoje).toBe(true);
    expect(c?.dias).toBe(0);
    expect(c?.horas).toBe(0);
  });
  it("26/12: passa a contar para o Ano Novo", () => {
    const c = contagemAteNatal(new Date(2026, 11, 26, 10, 0, 0));
    expect(c?.evento).toBe("ano-novo");
    expect(c?.dias).toBe(6);
    expect(c?.ehHoje).toBe(false);
  });
  it("01/01: é o dia do Ano Novo", () => {
    const c = contagemAteNatal(new Date(2027, 0, 1, 9, 0, 0));
    expect(c?.evento).toBe("ano-novo");
    expect(c?.ehHoje).toBe(true);
    expect(c?.dias).toBe(0);
  });
  it("02/01: recomeça a contagem para o próximo Natal", () => {
    const c = contagemAteNatal(new Date(2027, 0, 2, 10, 0, 0));
    expect(c?.evento).toBe("natal");
    expect(c?.dias).toBe(357);
    expect(c?.ehHoje).toBe(false);
  });
  it("fora do período natalino: sem contagem", () => {
    expect(contagemAteNatal(new Date(2026, 10, 30))).toBeNull();
    expect(contagemAteNatal(new Date(2027, 0, 7))).toBeNull();
  });
});
