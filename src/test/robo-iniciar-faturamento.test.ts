// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  resolver: vi.fn(),
  localizarEmpresa: vi.fn(),
  localizarMovimentacoes: vi.fn(),
  log: vi.fn(),
  empresa: null as any,
  atual: null as any,
  grupo: null as any,
  membros: [] as any[],
  retros: [] as any[],
}));

vi.mock("../../supabase/functions/_shared/robo-faturamento.ts", () => {
  class ApiError extends Error {
    constructor(public status: number, public code: string, public title: string, detail: string, public extra?: Record<string, unknown>) { super(detail); }
  }
  const bad = (detail: string) => new ApiError(400, "PARAMETRO_INVALIDO", "Parâmetro inválido", detail);
  const db = () => ({
    from: (table: string) => {
      const q: any = {
        select: () => q,
        eq: () => q,
        single: async () => table === "empresas"
          ? { data: mocks.empresa, error: null }
          : table === "financeiro_movimentacoes" ? { data: mocks.atual, error: null } : { data: null, error: null },
        maybeSingle: async () => table === "grupos_financeiros_contratos"
          ? { data: mocks.grupo, error: null }
          : { data: { display_name: "joao victor", username: "j.victor" }, error: null },
        then: (resolve: (v: unknown) => unknown) => Promise.resolve({
          data: table === "cobrancas_retroativas" ? mocks.retros : table === "grupos_financeiros_contratos" ? mocks.membros : [],
          error: null,
        }).then(resolve),
      };
      return q;
    },
    rpc: mocks.rpc,
  });
  return {
    ApiError,
    autenticar: vi.fn(),
    bad,
    db,
    json: (body: unknown, _cid: string, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }),
    localizarEmpresa: mocks.localizarEmpresa,
    localizarMovimentacoes: mocks.localizarMovimentacoes,
    dadosCobrancaEmpresa: async () => ({ tipo_cobranca: "NÃO-PRORATA", empresa: { codigo_contrato: "2194", cnpj: "12345678901234", razao_social: "EMPRESA TESTE" } }),
    problem: (e: any) => new Response(JSON.stringify({ code: e.code, detail: e.message, ...(e.extra ?? {}) }), {
      status: e.status, headers: { "Content-Type": "application/problem+json" },
    }),
    registrarLog: mocks.log,
    RE_COMPETENCIA: /^\d{4}-(0[1-9]|1[0-2])$/,
    RE_PERIODO: /^\d{2}-\d{2}$/,
    resolverUsuarioFaturamento: mocks.resolver,
    sha256hex: async () => "a".repeat(64),
    validarConfigFinanceiraRobo: (empresa: any) => {
      const faltantes: string[] = [];
      if (!empresa) return { ok: false, faltantes: ["Configurações não encontradas"] };
      if (empresa.data_emissao_fatura == null) faltantes.push("Data de emissão");
      if (empresa.data_vencimento_fatura == null) faltantes.push("Data vencimento");
      if (!empresa.config_financeira_confirmada) faltantes.push("Forma de pagamento", "Exige PO/PC?");
      return { ok: faltantes.length === 0, faltantes };
    },
  };
});

const functionPath = "../../supabase/functions/robo-iniciar-faturamento/index.ts";
const { handler } = await import(/* @vite-ignore */ functionPath);
const { ApiError: RoboApiError } = await import("../../supabase/functions/_shared/robo-faturamento.ts");
const USUARIO = { user_id: "9b131010-d0f1-491b-83c7-0cd640aaae0d", username: "j.victor", display_name: "joao victor" };
const MOV = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  empresa_id: "empresa-1",
  mes_referencia: "2026-11",
  periodo: "25-30",
  faturamento_iniciado_em: null,
  faturamento_iniciado_por: null,
  faturamento_iniciado_por_nome: null,
};

function request(over: Record<string, unknown> = {}) {
  return new Request("https://example.test/robo-iniciar-faturamento", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      codigo_contrato: "2194",
      cnpj: "18145858000100",
      competencia_movimentacao: "2026-11",
      periodo: "25-30",
      ...over,
    }),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.resolver.mockResolvedValue(USUARIO);
  mocks.localizarEmpresa.mockResolvedValue({ id: "empresa-1", cnpj: "18145858000100" });
  mocks.localizarMovimentacoes.mockResolvedValue([{ ...MOV }]);
  mocks.empresa = {
    id: "empresa-1",
    nome: "EMPRESA TESTE",
    codigo_contrato: "2194",
    data_emissao_fatura: 25,
    data_vencimento_fatura: 5,
    config_financeira_confirmada: true,
    exige_po_pc: true,
    envio_boleto_com_nota: false,
    observacao_padrao_financeiro: "Conferir pedido",
  };
  mocks.atual = {
    faturamento_iniciado_em: "2026-12-09T16:18:00Z",
    faturamento_iniciado_por: USUARIO.user_id,
    faturamento_iniciado_por_nome: USUARIO.display_name,
  };
  mocks.grupo = null;
  mocks.membros = [];
  mocks.retros = [{ valor_centavos: 12345, descricao: "Retroativo de novembro" }];
  mocks.rpc.mockResolvedValue({ data: 1, error: null });
  vi.stubGlobal("Deno", { env: { get: vi.fn((nome: string) => nome === "ORBIT_BILLING_WEBHOOK_URL" ? "https://orbit.test/hook" : nome === "ORBIT_BILLING_API_KEY" ? "chave-de-teste" : undefined) } });
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ status: 200 }));
});

describe("robo-iniciar-faturamento", () => {
  it("inicia como o usuário fixo e devolve grupo e os mesmos avisos da tela", async () => {
    mocks.grupo = { grupo_id: "grupo-1" };
    mocks.membros = [{ empresa_id: "empresa-1" }, { empresa_id: "empresa-2" }];
    const res = await handler(request());
    const body = await res.json();
    expect(res.status).toBe(201);
    expect(mocks.rpc).toHaveBeenCalledWith("aplicar_iniciar_faturamento_grupo_com_usuario", {
      p_mov_id: MOV.id,
      p_usuario: USUARIO.user_id,
    });
    expect(body).toMatchObject({
      financeiro_movimentacao_id: MOV.id,
      periodo: "25-30",
      ja_iniciado: false,
      iniciado_por_nome: "joao victor",
      iniciado_em: "2026-12-09T16:18:00Z",
      contratos_do_grupo: 2,
      avisos: {
        exige_po_pc: true,
        envio_boleto_com_nota: false,
        observacao: "Conferir pedido",
        retroativas: [{ valor_centavos: 12345, descricao: "Retroativo de novembro" }],
      },
    });
    expect(fetch).toHaveBeenCalledOnce();
    const payload = JSON.parse((vi.mocked(fetch).mock.calls[0][1] as RequestInit).body as string);
    expect(payload).toMatchObject({ user: "j.victor", company: "EMPRESA TESTE", contract: "2194" });
  });

  it("é idempotente e preserva autor e data de um início anterior", async () => {
    mocks.empresa.config_financeira_confirmada = false;
    mocks.localizarMovimentacoes.mockResolvedValue([{
      ...MOV,
      faturamento_iniciado_em: "2026-12-08T10:00:00Z",
      faturamento_iniciado_por: "outro-usuario",
      faturamento_iniciado_por_nome: "Pessoa anterior",
    }]);
    mocks.atual = {
      faturamento_iniciado_em: "2026-12-08T10:00:00Z",
      faturamento_iniciado_por: "outro-usuario",
      faturamento_iniciado_por_nome: "Pessoa anterior",
    };
    const res = await handler(request());
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body).toMatchObject({ ja_iniciado: true, iniciado_por_nome: "Pessoa anterior", iniciado_em: "2026-12-08T10:00:00Z" });
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("configuração incompleta bloqueia com os mesmos faltantes", async () => {
    mocks.empresa.data_emissao_fatura = null;
    mocks.empresa.data_vencimento_fatura = null;
    mocks.empresa.config_financeira_confirmada = false;
    const res = await handler(request());
    const body = await res.json();
    expect(res.status).toBe(422);
    expect(body).toMatchObject({
      code: "CONFIG_FINANCEIRA_INCOMPLETA",
      faltantes: ["Data de emissão", "Data vencimento", "Forma de pagamento", "Exige PO/PC?"],
    });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("usuário fixo inválido retorna 500 sem procurar ou iniciar movimentação", async () => {
    mocks.resolver.mockRejectedValue(new RoboApiError(500, "USUARIO_INVALIDO", "Usuário inválido", "Usuário fixo inexistente ou sem papel Financeiro/Admin"));
    const res = await handler(request());
    expect(res.status).toBe(500);
    expect((await res.json()).code).toBe("USUARIO_INVALIDO");
    expect(mocks.localizarEmpresa).not.toHaveBeenCalled();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("movimentação ambígua devolve os períodos e não inicia", async () => {
    mocks.localizarMovimentacoes.mockResolvedValue([{ ...MOV }, { ...MOV, id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", periodo: "20-25" }]);
    const res = await handler(request({ periodo: null }));
    const body = await res.json();
    expect(res.status).toBe(409);
    expect(body).toMatchObject({ code: "MOVIMENTACAO_AMBIGUA", periodos: ["25-30", "20-25"] });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("falha do Orbit não derruba um início concluído", async () => {
    vi.mocked(fetch).mockRejectedValue(new Error("Orbit indisponível"));
    const res = await handler(request());
    expect(res.status).toBe(201);
    expect((await res.json()).ja_iniciado).toBe(false);
  });

  it("CNPJ divergente de formato é recusado antes de qualquer gravação", async () => {
    const res = await handler(request({ cnpj: "123" }));
    expect(res.status).toBe(400);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});
