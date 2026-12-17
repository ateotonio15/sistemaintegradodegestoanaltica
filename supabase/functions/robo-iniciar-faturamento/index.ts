// Inicia o faturamento pelo usuário fixo configurado, reproduzindo o botão da tela.
// Servidor-a-servidor (HMAC, sem CORS). Não altera a RPC usada pela interface.
import {
  ApiError, autenticar, bad, db, json, localizarEmpresa, localizarMovimentacoes, dadosCobrancaEmpresa, problem,
  registrarLog, RE_COMPETENCIA, RE_PERIODO, resolverUsuarioFaturamento, sha256hex,
  validarConfigFinanceiraRobo,
} from "../_shared/robo-faturamento.ts";

const FUNCAO = "robo-iniciar-faturamento";

type Corpo = {
  codigo_contrato: string;
  cnpj: string;
  competencia_movimentacao: string;
  periodo: string | null;
};

function lerCorpo(valor: unknown): Corpo {
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) throw bad("Corpo JSON inválido");
  const b = valor as Record<string, unknown>;
  const codigo = typeof b.codigo_contrato === "string" ? b.codigo_contrato.trim() : "";
  const cnpj = typeof b.cnpj === "string" ? b.cnpj.replace(/\D/g, "") : "";
  const competencia = typeof b.competencia_movimentacao === "string" ? b.competencia_movimentacao.trim() : "";
  const periodo = b.periodo === undefined || b.periodo === null
    ? null
    : typeof b.periodo === "string" ? b.periodo.trim() : "";
  if (!codigo || codigo.length > 100) throw bad("codigo_contrato é obrigatório");
  if (cnpj.length !== 14) throw bad("cnpj deve ter 14 dígitos");
  if (!RE_COMPETENCIA.test(competencia)) throw bad("competencia_movimentacao no formato YYYY-MM");
  if (periodo !== null && !RE_PERIODO.test(periodo)) throw bad("periodo no formato DD-DD");
  return { codigo_contrato: codigo, cnpj, competencia_movimentacao: competencia, periodo };
}

async function avisosDaEmpresa(empresaId: string, competencia: string, empresa: {
  exige_po_pc: boolean | null;
  envio_boleto_com_nota: boolean | null;
  observacao_padrao_financeiro: string | null;
}) {
  const { data, error } = await db().from("cobrancas_retroativas")
    .select("valor_centavos, descricao").eq("empresa_id", empresaId).eq("competencia", competencia);
  if (error) throw new ApiError(500, "ERRO_INTERNO", "Erro interno", "Falha ao consultar os avisos do faturamento");
  return {
    exige_po_pc: !!empresa.exige_po_pc,
    envio_boleto_com_nota: !!empresa.envio_boleto_com_nota,
    observacao: empresa.observacao_padrao_financeiro?.trim() || null,
    retroativas: (data ?? []).map((r: { valor_centavos: number | null; descricao: string | null }) => ({
      valor_centavos: r.valor_centavos ?? 0,
      descricao: r.descricao ?? null,
    })),
  };
}

async function quantidadeContratosDoGrupo(empresaId: string): Promise<number> {
  const { data: vinculo, error } = await db().from("grupos_financeiros_contratos")
    .select("grupo_id").eq("empresa_id", empresaId).eq("ativo", true).maybeSingle();
  if (error) throw new ApiError(500, "ERRO_INTERNO", "Erro interno", "Falha ao consultar o grupo financeiro");
  if (!vinculo?.grupo_id) return 1;
  const { data, error: erroMembros } = await db().from("grupos_financeiros_contratos")
    .select("empresa_id").eq("grupo_id", vinculo.grupo_id).eq("ativo", true);
  if (erroMembros) throw new ApiError(500, "ERRO_INTERNO", "Erro interno", "Falha ao consultar o grupo financeiro");
  return Math.max(1, new Set((data ?? []).map((m: { empresa_id: string }) => m.empresa_id)).size);
}

async function notificarOrbit(empresa: { nome: string; codigo_contrato: string | null }, username: string) {
  const url = Deno.env.get("ORBIT_BILLING_WEBHOOK_URL");
  const apiKey = Deno.env.get("ORBIT_BILLING_API_KEY");
  if (!url || !apiKey) return;
  try {
    const resposta = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": apiKey },
      body: JSON.stringify({
        user: username,
        company: empresa.nome,
        contract: empresa.codigo_contrato,
        date: new Date().toISOString().slice(0, 10),
      }),
    });
    console.log("[orbit-billing-notify]", resposta.status, empresa.nome, empresa.codigo_contrato);
  } catch (erro) {
    console.error("[orbit-billing-notify] erro", erro);
  }
}

export async function handler(req: Request): Promise<Response> {
  const cidIn = req.headers.get("X-Correlation-Id");
  const correlationId = cidIn && cidIn.length <= 100 ? cidIn : crypto.randomUUID();
  const log: Record<string, unknown> = { funcao: FUNCAO, correlation_id: correlationId };
  try {
    if (req.method !== "POST") throw new ApiError(405, "METODO_NAO_PERMITIDO", "Método não permitido", "Somente POST");
    const raw = new Uint8Array(await req.arrayBuffer());
    if (raw.byteLength > 4096) throw bad("Corpo muito grande");
    await autenticar(req, FUNCAO, await sha256hex(raw));
    const usuario = await resolverUsuarioFaturamento();
    if (!(req.headers.get("Content-Type") ?? "").toLowerCase().startsWith("application/json")) {
      throw bad("Content-Type deve ser application/json");
    }
    let corpoJson: unknown;
    try { corpoJson = JSON.parse(new TextDecoder().decode(raw)); } catch { throw bad("JSON inválido"); }
    const corpo = lerCorpo(corpoJson);
    Object.assign(log, {
      codigo_contrato: corpo.codigo_contrato,
      competencia_movimentacao: corpo.competencia_movimentacao,
      periodo: corpo.periodo,
    });

    const empresaLocalizada = await localizarEmpresa(corpo.codigo_contrato, corpo.cnpj);
    const movs = await localizarMovimentacoes(empresaLocalizada.id, corpo.competencia_movimentacao, corpo.periodo);
    if (movs.length === 0) {
      throw new ApiError(404, "MOVIMENTACAO_NAO_ENCONTRADA", "Não encontrado", "Nenhuma movimentação nessa competência" + (corpo.periodo ? " e período" : ""));
    }
    if (movs.length > 1) {
      throw new ApiError(409, "MOVIMENTACAO_AMBIGUA", "Conflito", "Mais de uma movimentação; informe o periodo", {
        periodos: movs.map((m) => m.periodo),
      });
    }
    const mov = movs[0];
    log.financeiro_movimentacao_id = mov.id;

    const { data: empresa, error: erroEmpresa } = await db().from("empresas")
      .select("id, nome, codigo_contrato, data_emissao_fatura, data_vencimento_fatura, config_financeira_confirmada, exige_po_pc, envio_boleto_com_nota, observacao_padrao_financeiro")
      .eq("id", empresaLocalizada.id).single();
    if (erroEmpresa || !empresa) throw new ApiError(500, "ERRO_INTERNO", "Erro interno", "Falha ao validar a configuração financeira");
    const validacao = validarConfigFinanceiraRobo(empresa);
    if (!mov.faturamento_iniciado_em && !validacao.ok) {
      throw new ApiError(422, "CONFIG_FINANCEIRA_INCOMPLETA", "Configuração financeira incompleta", "Preencha as configurações financeiras antes de iniciar", {
        faltantes: validacao.faltantes,
      });
    }

    const avisos = await avisosDaEmpresa(empresa.id, corpo.competencia_movimentacao, empresa);
    const contratosDoGrupo = await quantidadeContratosDoGrupo(empresa.id);
    let jaIniciado = !!mov.faturamento_iniciado_em;

    if (!jaIniciado) {
      const { data: resultado, error: erroInicio } = await db().rpc("aplicar_iniciar_faturamento_grupo_com_usuario", {
        p_mov_id: mov.id,
        p_usuario: usuario.user_id,
      });
      if (erroInicio) {
        if (/permissão|usuário/i.test(erroInicio.message ?? "")) {
          throw new ApiError(500, "USUARIO_INVALIDO", "Usuário inválido", "Usuário fixo inexistente ou sem papel Financeiro/Admin");
        }
        throw new ApiError(422, "BLOQUEADO_PELO_SIGA", "Gravação bloqueada", erroInicio.message ?? "O SIGA recusou o início");
      }
      jaIniciado = Number(resultado) === 0;
    }

    const { data: atual, error: erroAtual } = await db().from("financeiro_movimentacoes")
      .select("faturamento_iniciado_em, faturamento_iniciado_por, faturamento_iniciado_por_nome")
      .eq("id", mov.id).single();
    if (erroAtual || !atual?.faturamento_iniciado_em) {
      throw new ApiError(500, "ERRO_INTERNO", "Erro interno", "Não foi possível confirmar o início do faturamento");
    }
    let iniciadoPorNome = atual.faturamento_iniciado_por_nome as string | null;
    if (!iniciadoPorNome && atual.faturamento_iniciado_por) {
      const { data: perfil } = await db().from("profiles")
        .select("display_name, username").eq("user_id", atual.faturamento_iniciado_por).maybeSingle();
      iniciadoPorNome = perfil?.display_name ?? perfil?.username ?? "Usuário";
    }

    if (!jaIniciado) await notificarOrbit(empresa, usuario.username);

    const cobranca = await dadosCobrancaEmpresa(empresa.id);
    const body = {
      financeiro_movimentacao_id: mov.id,
      periodo: mov.periodo,
      ja_iniciado: jaIniciado,
      iniciado_por_nome: iniciadoPorNome ?? "Usuário",
      iniciado_em: atual.faturamento_iniciado_em,
      contratos_do_grupo: contratosDoGrupo,
      ...cobranca,
      avisos,
      correlation_id: correlationId,
    };
    const status = jaIniciado ? 200 : 201;
    await registrarLog({ ...log, status_http: status, resultado: jaIniciado ? "JA_INICIADO" : "INICIADO" });
    return json(body, correlationId, status);
  } catch (e) {
    const err = e instanceof ApiError ? e : new ApiError(500, "ERRO_INTERNO", "Erro interno", "Erro inesperado");
    if (!(e instanceof ApiError)) console.error(JSON.stringify({ nivel: "erro", erro: String(e), correlation_id: correlationId }));
    await registrarLog({ ...log, status_http: err.status, resultado: err.code });
    return problem(err, correlationId);
  }
}

if (import.meta.main) Deno.serve(handler);
