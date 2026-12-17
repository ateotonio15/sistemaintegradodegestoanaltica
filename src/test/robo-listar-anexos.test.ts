// @vitest-environment node
import { expect, it, vi } from "vitest";

vi.mock("../../supabase/functions/_shared/robo-faturamento.ts", () => {
  class ApiError extends Error {
    constructor(public status: number, public code: string, public title: string, detail: string, public extra?: Record<string, unknown>) { super(detail); }
  }
  const anexos = [
    { id: "original", financeiro_movimentacao_id: "mov", nome_arquivo: "mensalidade.xlsx", created_at: "2026-12-01", origem: "normal", lote: "L-1", competencia_cobranca: "2026-12", tamanho_bytes: 100, relatorio_fonte_id: null },
    { id: "relatorio", financeiro_movimentacao_id: "mov", nome_arquivo: "FATURAMENTO.xlsx", created_at: "2026-12-02", origem: "Relatório do cliente (gerado)", lote: "L-1", competencia_cobranca: "2026-12", tamanho_bytes: 90, relatorio_fonte_id: "original" },
  ];
  const q: any = {
    select: () => q,
    in: () => q,
    order: async () => ({ data: anexos, error: null }),
  };
  return {
    ApiError,
    autenticar: async (req: Request) => new URL(req.url),
    bad: (detail: string) => new ApiError(400, "PARAMETRO_INVALIDO", "Parâmetro inválido", detail),
    db: () => ({ from: () => q }),
    json: (body: unknown, _cid: string, status = 200) => new Response(JSON.stringify(body), { status }),
    localizarEmpresa: async () => ({ id: "empresa" }),
    localizarMovimentacoes: async () => [{ id: "mov", empresa_id: "empresa", mes_referencia: "2026-11", periodo: "25-30" }],
    dadosCobrancaEmpresa: async () => ({ tipo_cobranca: "NÃO-PRORATA", empresa: { codigo_contrato: "2194", cnpj: "12345678901234", razao_social: "EMPRESA TESTE" } }),
    problem: (e: any) => new Response(JSON.stringify({ code: e.code }), { status: e.status }),
    registrarLog: vi.fn(),
    RE_COMPETENCIA: /^\d{4}-(0[1-9]|1[0-2])$/,
    RE_PERIODO: /^\d{2}-\d{2}$/,
    sha256hex: async () => "a".repeat(64),
  };
});

const path = "../../supabase/functions/robo-listar-anexos-faturamento/index.ts";
const { handler } = await import(/* @vite-ignore */ path);

it("relatório do cliente devolve o lote e a competência de cobrança herdados do original", async () => {
  const res = await handler(new Request("https://example.test/robo-listar-anexos-faturamento?codigo_contrato=2194&competencia_movimentacao=2026-11&periodo=25-30"));
  expect(res.status).toBe(200);
  const body = await res.json();
  expect(body.data[0].anexos).toEqual([
    expect.objectContaining({ id: "original", tipo: "original", lote: "L-1", origem: "normal" }),
    expect.objectContaining({ id: "relatorio", tipo: "relatorio_cliente", lote: "L-1", competencia_cobranca: "2026-12" }),
  ]);
});
