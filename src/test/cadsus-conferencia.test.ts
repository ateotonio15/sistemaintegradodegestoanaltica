import { describe, expect, it, vi } from "vitest";
import { classificar, cpfValido, dataNascBr, emFila, extrairCns, semRepetir } from "../../supabase/functions/_shared/cadsus-conferencia";
import { buscarCnsPorCpf } from "../../supabase/functions/_shared/cns-service";
import { aplicarEscolha, aplicarResposta, conferenciaLocal, mascararCns, pendenciasCadsus, precisaNovaTentativa, resumoCadsus } from "@/lib/cadsus-conferencia";

if (!AbortSignal.timeout) (AbortSignal as any).timeout = () => new AbortController().signal; // jsdom não traz
const CPF = "52998224725", A = "700000000000001", B = "898000000000002", T = "2026-12-12T10:00:00Z";
const b = (extra: object = {}) => ({ linha: 2, cpf: CPF, data_nasc: "01/01/1990", cns: "", ...extra });
const resposta = (corpo: unknown, ok = true) => (async () => ({ ok, json: async () => corpo, body: null })) as unknown as typeof fetch;

describe("regras da Conferência CADSUS no servidor", () => {
  it("CPF e data de nascimento inválidos são barrados antes da consulta", () => {
    expect(cpfValido("11111111111")).toBe(false);
    expect(cpfValido(CPF)).toBe(true);
    expect(dataNascBr("31/02/1990")).toBeNull();
    expect(dataNascBr("01/01/2999")).toBeNull();
    expect(dataNascBr("")).toBeNull();
    expect(dataNascBr("1990-01-05")).toBe("05/01/1990");
  });
  it("só aceita CNS com exatamente 15 dígitos, lido de json.data.cns", () => {
    expect(extrairCns({ data: { cns: A } })).toBe(A);
    expect(extrairCns({ data: { cns: "70000000000000" } })).toBeNull();
    expect(extrairCns({ data: null })).toBeNull();
  });
  it("CNS vazio ou incompleto é preenchido; igual é conferido; diferente é divergente", () => {
    const achou = { tipo: "localizado" as const, cns: A };
    expect(classificar("", achou)).toBe("cns_preenchido");
    expect(classificar("7000", achou)).toBe("cns_preenchido");
    expect(classificar(A, achou)).toBe("cns_conferido");
    expect(classificar(B, achou)).toBe("cns_divergente");
    expect(classificar(B, { tipo: "nao_localizado" })).toBe("nao_localizado");
    expect(classificar(B, { tipo: "indisponivel" })).toBe("indisponivel");
  });
  it("mesmo CPF + nascimento é consultado uma vez só, e falha técnica não vira erro cadastral", async () => {
    const consultar = vi.fn(async (cpf: string) => { if (cpf === "x") throw new Error("timeout"); return "ok"; });
    const unica = semRepetir(consultar, "indisponivel");
    expect(await Promise.all([unica(CPF, "01/01/1990"), unica(CPF, "01/01/1990"), unica("x", "01/01/1990")])).toEqual(["ok", "ok", "indisponivel"]);
    expect(consultar).toHaveBeenCalledTimes(2);
  });
  it("a fila nunca dispara todas as consultas de uma vez", async () => {
    let ativas = 0, pico = 0;
    const out = await emFila(Array.from({ length: 30 }, (_, i) => i), 4, async (n) => { pico = Math.max(pico, ++ativas); await new Promise((r) => setTimeout(r, 1)); ativas--; return n * 2; });
    expect(pico).toBeLessThanOrEqual(4);
    expect(out[29]).toBe(58);
  });
  it("o serviço envia nrCpf e dtNascimento, e separa não localizado de falha técnica", async () => {
    const chamada = vi.fn(resposta({ status: true, data: { cns: A } }));
    expect(await buscarCnsPorCpf("529.982.247-25", "01/01/1990", chamada as unknown as typeof fetch)).toBe(A);
    expect(JSON.parse((chamada.mock.calls[0] as unknown as [string, { body: string }])[1].body)).toEqual({ nrCpf: "529.982.247-25", dtNascimento: "01/01/1990" });
    expect(await buscarCnsPorCpf("x", "y", resposta({ status: true, message: "Comunicação DATASUS feita.", data: { status: false, message: "CNS não detectado" } }))).toBeNull();
    await expect(buscarCnsPorCpf("x", "y", resposta({}, false))).rejects.toThrow();
    await expect(buscarCnsPorCpf("x", "y", resposta({ status: false, data: [{ path: ["nrCpf"] }] }))).rejects.toThrow();
    await expect(buscarCnsPorCpf("x", "y", (async () => { throw new Error("rede"); }) as unknown as typeof fetch)).rejects.toThrow();
  });
});

describe("resultado da Conferência CADSUS na tela", () => {
  it("CPF inválido e data inválida não seguem para a consulta; CPF vazio fica fora", () => {
    expect(conferenciaLocal(b({ cpf: "11111111111" }), T)?.status).toBe("cpf_invalido");
    expect(conferenciaLocal(b({ data_nasc: "32/01/1990" }), T)?.status).toBe("data_invalida");
    expect(conferenciaLocal(b({ cpf: "" }), T)).toBeUndefined();
    expect(conferenciaLocal(b(), T)).toBeNull();
  });
  it("preenche o CNS ausente com o do CADSUS", () => {
    const c = aplicarResposta(b({ cns: "123" }), { linha: 2, status: "cns_preenchido", cns_cadsus: A }, T);
    expect([c.cns_final, c.origem_cns]).toEqual([A, "cadsus"]);
  });
  it("CNS divergente não é substituído sem escolha, e a escolha vale só para os mesmos cartões", () => {
    const c = aplicarResposta(b({ cns: B }), { linha: 2, status: "cns_divergente", cns_cadsus: A }, T);
    expect([c.cns_final, c.cns_layout, c.cns_cadsus, c.escolha]).toEqual([B, B, A, null]);
    const escolhido = aplicarEscolha(c, "cadsus");
    expect([escolhido.cns_final, escolhido.origem_cns]).toEqual([A, "cadsus"]);
    expect(aplicarResposta(b({ cns: B, cadsus: escolhido }), { linha: 2, status: "cns_divergente", cns_cadsus: A }, T).cns_final).toBe(A);
    expect(aplicarResposta(b({ cns: B, cadsus: escolhido }), { linha: 2, status: "cns_divergente", cns_cadsus: "700000000000009" }, T).cns_final).toBe(B);
  });
  it("não localizado e indisponível nunca recebem CNS inventado", () => {
    for (const status of ["nao_localizado", "indisponivel"] as const) {
      const c = aplicarResposta(b(), { linha: 2, status }, T);
      expect([c.cns_final, c.cns_cadsus]).toEqual(["", null]);
    }
  });
  it("resumo, pendências e nova tentativa: indisponível não é pendência do beneficiário", () => {
    const lista = [
      b({ linha: 2, cadsus: aplicarResposta(b(), { linha: 2, status: "cns_preenchido", cns_cadsus: A }, T) }),
      b({ linha: 3, cns: A, cadsus: aplicarResposta(b({ cns: A }), { linha: 3, status: "cns_conferido", cns_cadsus: A }, T) }),
      b({ linha: 4, cns: B, cadsus: aplicarResposta(b({ cns: B }), { linha: 4, status: "cns_divergente", cns_cadsus: A }, T) }),
      b({ linha: 5, cadsus: aplicarResposta(b(), { linha: 5, status: "nao_localizado" }, T) }),
      b({ linha: 6, cadsus: aplicarResposta(b(), { linha: 6, status: "indisponivel", origem: "erro_tecnico" }, T) }),
      b({ linha: 7, cpf: "11111111111", cadsus: conferenciaLocal(b({ cpf: "11111111111" }), T) }),
    ];
    const r = resumoCadsus(lista);
    expect([r.analisados, r.localizados, r.preenchidos, r.divergencias, r.nao_localizados, r.indisponiveis, r.cpf_invalidos]).toEqual([6, 3, 1, 1, 1, 1, 1]);
    expect(pendenciasCadsus(lista).map((p) => p.linha)).toEqual([4, 5]);
    expect(lista.filter(precisaNovaTentativa).map((x) => x.linha)).toEqual([6]);
  });
  it("mascara o CNS mostrando só os 4 últimos dígitos", () => {
    expect(mascararCns("700000000001234")).toBe("***********1234");
    expect(mascararCns("")).toBe("—");
  });
});
