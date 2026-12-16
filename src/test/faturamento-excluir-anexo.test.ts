// @vitest-environment node
import { expect, it, vi } from "vitest";

const { state, preparar, consulta } = vi.hoisted(() => {
  const state = {
    anexos: [] as any[],
    recebimentos: [] as any[],
    status: "Faturado",
    removidos: [] as string[],
    excluidos: [] as string[],
    removerErro: null as null | { message: string },
  };

  function consulta(table: string) {
    const filtros: Array<(r: any) => boolean> = [];
    let modo: "select" | "delete" = "select";
    const linhas = () => (table === "anexos_financeiro" ? state.anexos : state.recebimentos).filter((r) => filtros.every((f) => f(r)));
    const q: any = {
      select: () => q,
      eq: (k: string, v: unknown) => { filtros.push((r) => r[k] === v); return q; },
      not: (k: string, _op: string, v: unknown) => { filtros.push((r) => r[k] !== v); return q; },
      delete: () => { modo = "delete"; return q; },
      then: (resolve: (v: unknown) => unknown) => {
        if (modo === "delete") {
          const alvos = linhas();
          state.anexos = state.anexos.filter((r) => !alvos.includes(r));
          state.excluidos.push(...alvos.map((r) => r.id));
          return resolve({ data: null, error: null });
        }
        return resolve({ data: linhas(), error: null });
      },
    };
    return q;
  }

  function preparar(anexos: any[], recebimentos: any[] = []) {
    state.anexos = anexos.map((a) => ({ ...a }));
    state.recebimentos = recebimentos.map((a) => ({ ...a }));
    state.removidos = [];
    state.excluidos = [];
    state.removerErro = null;
    state.status = "Faturado";
  }

  return { state, preparar, consulta };
});

vi.mock("../../supabase/functions/_shared/robo-faturamento.ts", () => {
  class ApiError extends Error {
    constructor(public status: number, public code: string, public title: string, detail: string, public extra?: Record<string, unknown>) { super(detail); }
  }
  return {
    ApiError,
    autenticar: async () => new URL("https://example.test/faturamento-excluir-anexo"),
    bad: (detail: string) => new ApiError(400, "PARAMETRO_INVALIDO", "Parâmetro inválido", detail),
    db: () => ({
      from: (t: string) => consulta(t),
      storage: {
        from: () => ({
          remove: async (paths: string[]) => {
            state.removidos.push(...paths);
            return { error: state.removerErro };
          },
        }),
      },
      rpc: async () => ({ data: state.status, error: null }),
    }),
    json: (body: unknown, _cid: string, status = 200) => new Response(JSON.stringify(body), { status }),
    problem: (e: any) => new Response(JSON.stringify({ code: e.code, detail: e.message }), { status: e.status }),
    registrarLog: vi.fn(),
    resolverUsuarioFaturamento: async () => ({ user_id: "u", username: "robo", display_name: "Robô" }),
    sha256hex: async () => "a".repeat(64),
  };
});

const path = "../../supabase/functions/faturamento-excluir-anexo/index.ts";
const { handler } = await import(/* @vite-ignore */ path);

const MOV = "11111111-1111-1111-1111-111111111111";
const ORIGINAL = "22222222-2222-2222-2222-222222222222";
const RELATORIO = "33333333-3333-3333-3333-333333333333";
const NOTA = "44444444-4444-4444-4444-444444444444";

const original = {
  id: ORIGINAL, financeiro_movimentacao_id: MOV, nome_arquivo: "MENSALIDADE_12_detalhes.xlsx",
  storage_path: "emp/mov/x.xlsx", bucket: "anexos-financeiro", origem: "normal",
  relatorio_fonte_id: null, compartilhado_grupo: false,
};
const relatorio = {
  id: RELATORIO, financeiro_movimentacao_id: MOV, nome_arquivo: "FATURAMENTO_12_detalhes.xlsx",
  storage_path: "emp/mov/r.xlsx", bucket: "anexos-financeiro", origem: "Relatório do cliente (gerado)",
  relatorio_fonte_id: ORIGINAL, compartilhado_grupo: false,
};
const nota = {
  id: NOTA, financeiro_movimentacao_id: MOV, nome_arquivo: "NFS-e_12.pdf",
  storage_path: "emp/mov/n.pdf", bucket: "anexos-financeiro", origem: "central_nfse",
  relatorio_fonte_id: null, compartilhado_grupo: false,
};

const req = (anexoId: string) =>
  new Request("https://example.test/faturamento-excluir-anexo", {
    method: "POST",
    body: JSON.stringify({ anexo_id: anexoId }),
  });

it("exclui o Excel original quando já há relatório e nota fiscal, sem mudar o status", async () => {
  preparar([original, relatorio, nota]);
  const res = await handler(req(ORIGINAL));
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true, anexo_id: ORIGINAL, nome: "MENSALIDADE_12_detalhes.xlsx", status_movimentacao: "Faturado" });
  expect(state.excluidos).toEqual([ORIGINAL]);
  expect(state.removidos).toEqual(["emp/mov/x.xlsx"]);
  expect(state.anexos.map((a) => a.id)).toEqual([RELATORIO, NOTA]);
});

it("recusa excluir o relatório do cliente", async () => {
  preparar([original, relatorio, nota]);
  const res = await handler(req(RELATORIO));
  expect(res.status).toBe(409);
  expect((await res.json()).code).toBe("NAO_PERMITIDO");
  expect(state.excluidos).toEqual([]);
});

it("recusa arquivo fora do padrão MENSALIDADE_<número>_detalhes.xlsx", async () => {
  preparar([{ ...original, nome_arquivo: "LAYOU INCLUSÃO PORTAL.xlsx" }, relatorio, nota]);
  const res = await handler(req(ORIGINAL));
  expect(res.status).toBe(409);
  expect((await res.json()).code).toBe("NAO_PERMITIDO");
  expect(state.excluidos).toEqual([]);
});

it("recusa quando a movimentação ainda não tem relatório do cliente", async () => {
  preparar([original, nota]);
  const res = await handler(req(ORIGINAL));
  expect(res.status).toBe(409);
  expect((await res.json()).code).toBe("SEM_RELATORIO");
  expect(state.excluidos).toEqual([]);
});

it("recusa quando a movimentação ainda não tem nota fiscal anexada", async () => {
  preparar([original, relatorio]);
  const res = await handler(req(ORIGINAL));
  expect(res.status).toBe(409);
  expect((await res.json()).code).toBe("SEM_NOTA_FISCAL");
  expect(state.excluidos).toEqual([]);
});

it("aceita a nota fiscal vinda de um recebimento vinculado", async () => {
  preparar([original, relatorio], [{ id: NOTA, movimentacao_destino_id: MOV, estado: "vinculado" }]);
  const res = await handler(req(ORIGINAL));
  expect(res.status).toBe(200);
  expect(state.excluidos).toEqual([ORIGINAL]);
});

it("devolve 404 para anexo inexistente", async () => {
  preparar([original, relatorio, nota]);
  const res = await handler(req("99999999-9999-9999-9999-999999999999"));
  expect(res.status).toBe(404);
  expect((await res.json()).code).toBe("ANEXO_NAO_ENCONTRADO");
});

it("devolve 400 para anexo_id que não é UUID", async () => {
  preparar([original, relatorio, nota]);
  const res = await handler(req("x"));
  expect(res.status).toBe(400);
  expect((await res.json()).code).toBe("PARAMETRO_INVALIDO");
});
