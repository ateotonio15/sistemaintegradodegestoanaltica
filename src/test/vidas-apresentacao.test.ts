import { describe, expect, it } from "vitest";
import { filtrarParticipante, temPendenciaParticipante } from "@/components/implantacao/vidas-apresentacao";
import type { BeneficiarioLido, ValidacaoResultado } from "@/lib/relatorio-vidas-validator";

const T = "2026-11-25T15:43:00Z";
const cadsus = (status: any, extra: object = {}) => ({ status, cns_layout: "", cns_cadsus: null, cns_final: "", origem_cns: null, origem: "teste", consultado_em: T, ...extra });
const titular: BeneficiarioLido = { linha: 2, nome: "Titular Teste", cpf: "52998224725", data_nasc: "01/01/1990", sexo: "", tipo: "TITULAR", grau: "", titular_linha: null, cadsus: cadsus("indisponivel") };
const filho: BeneficiarioLido = { ...titular, linha: 3, nome: "Dependente Teste", tipo: "FILHO", grau: "6", titular_linha: 2 };
const base = { pendencias: [], beneficiarios: [titular, filho] } as unknown as ValidacaoResultado;

describe("apresentação dos participantes", () => {
  it("separa titulares e dependentes sem modificar vínculos", () => {
    expect(base.beneficiarios?.filter((b) => filtrarParticipante(b, "titulares", base)).map((b) => b.linha)).toEqual([2]);
    expect(base.beneficiarios?.filter((b) => filtrarParticipante(b, "dependentes", base)).map((b) => b.linha)).toEqual([3]);
    expect(filho.titular_linha).toBe(2);
  });
  it("consulta indisponível não é pendência, mas CPF inválido e erro de leitura sim", () => {
    expect(temPendenciaParticipante(titular, base)).toBe(false);
    expect(temPendenciaParticipante({ ...filho, cpf: "11111111111" }, base)).toBe(true);
    const comErro = { ...base, pendencias: [{ linha: 3, coluna: "NOME DA MAE", motivo: "Ausente", severidade: "alerta" as const }] };
    expect([titular, filho].filter((b) => filtrarParticipante(b, "pendencias", comErro)).map((b) => b.linha)).toEqual([3]);
  });
  it("divergência aberta e não localizado entram no filtro de pendências; divergência resolvida sai", () => {
    expect(temPendenciaParticipante({ ...titular, cadsus: cadsus("nao_localizado") }, base)).toBe(true);
    expect(temPendenciaParticipante({ ...titular, cadsus: cadsus("cns_divergente") }, base)).toBe(true);
    expect(temPendenciaParticipante({ ...titular, cadsus: cadsus("cns_divergente", { escolha: "layout" }) }, base)).toBe(false);
    expect(temPendenciaParticipante({ ...titular, cadsus: cadsus("cns_conferido") }, base)).toBe(false);
  });
});
