import { describe, it, expect } from "vitest";
import { agrupar, contaNoPainel, diaSemanaDe, ehNoturna, periodoAnterior, statusCorrida, NAO_INFORMADO } from "@/lib/uber-dashboard";

const c = (o: any) => ({ valor: 10, tem_reembolso: false, cancelada: false, status_importacao: "completa", colaborador: "", data: "2026-11-02", horario: "10:00", ...o });

describe("uber dashboard", () => {
  it("pendentes ficam fora por padrão e canceladas nunca contam", () => {
    expect(contaNoPainel(c({ status_importacao: "pendente" }), false)).toBe(false);
    expect(contaNoPainel(c({ status_importacao: "pendente" }), true)).toBe(true);
    expect(contaNoPainel(c({ cancelada: true, status_importacao: "pendente" }), true)).toBe(false);
    expect(statusCorrida(c({ cancelada: true }))).toBe("cancelada");
  });
  it("noturna é 19h00 a 04h59", () => {
    expect(ehNoturna(19)).toBe(true); expect(ehNoturna(4)).toBe(true);
    expect(ehNoturna(5)).toBe(false); expect(ehNoturna(18)).toBe(false); expect(ehNoturna(null)).toBe(false);
  });
  it("semana começa na segunda sem deslocar o dia", () => {
    expect(diaSemanaDe("2026-11-02")).toBe(0); // segunda
    expect(diaSemanaDe("2026-11-01")).toBe(6); // domingo
  });
  it("Não informado sempre por último", () => {
    const r = agrupar([c({ empresa: "", valor: 999 }), c({ empresa: "A", valor: 1 })] as any, (x: any) => x.empresa || NAO_INFORMADO);
    expect(r.map((x) => x.nome)).toEqual(["A", NAO_INFORMADO]);
  });
  it("período anterior de mesma duração", () => {
    expect(periodoAnterior("2026-11-01", "2026-11-27")).toEqual({ de: "2026-10-05", ate: "2026-10-31" });
  });
});

import { rankingResponsaveis, mesesDoIntervalo, passaFacetas, respDe } from "@/lib/uber-dashboard";
describe("ranking por responsável", () => {
  const rows = [
    c({ responsavel: "Jaina Oliveira", valor: 30, importacao_id: "x" }), c({ responsavel: "jaina oliveira", valor: 20 }),
    c({ responsavel: "Márcia Ribeiro", valor: 10 }), c({ responsavel: "Márcia Ribeiro", valor: 10 }), c({ responsavel: "Márcia Ribeiro", valor: 10 }),
    c({ responsavel: null, valor: 100 }),
  ] as any[];
  it("importadas contam no responsável da corrida e percentual é sobre o total filtrado", () => {
    const r = rankingResponsaveis(rows);
    expect(r[0]).toMatchObject({ nome: "Jaina Oliveira", qtd: 2, valor: 50, pos: 1 });
    expect(r[0].pct).toBeCloseTo((50 / 180) * 100);
    expect(r[r.length - 1]).toMatchObject({ nome: NAO_INFORMADO, pos: 0 });
  });
  it("ordena por quantidade e por menor valor", () => {
    expect(rankingResponsaveis(rows, "maior_qtd")[0].nome).toBe("Márcia Ribeiro");
    expect(rankingResponsaveis(rows, "menor_valor")[0].nome).toBe("Márcia Ribeiro");
  });
  it("filtro de responsável usa o vínculo real", () => {
    expect(passaFacetas(rows[1], { de: "", ate: "", responsavel: "Jaina Oliveira" })).toBe(true);
    expect(passaFacetas(rows[2], { de: "", ate: "", responsavel: "Jaina Oliveira" })).toBe(false);
    expect(respDe({ responsavel: "" })).toBe(NAO_INFORMADO);
  });
  it("meses do gráfico seguem o período escolhido", () => {
    expect(mesesDoIntervalo("2026-03-01", "2026-11-30")).toEqual(["2026-03","2026-04","2026-05","2026-06","2026-07","2026-08","2026-09","2026-10","2026-11"]);
    expect(mesesDoIntervalo("2026-11-01", "2026-11-30")).toEqual(["2026-06","2026-07","2026-08","2026-09","2026-10","2026-11"]);
  });
  it("comparativo usa período anterior de mesma duração", () => {
    expect(periodoAnterior("2026-09-01", "2026-09-30")).toEqual({ de: "2026-08-01", ate: "2026-08-31" });
    expect(periodoAnterior("2026-11-05", "2026-12-04")).toEqual({ de: "2026-10-06", ate: "2026-11-04" });
  });
});
