// Lista anexos da movimentação do Financeiro para o robô (sem URLs de download).
import {
  ApiError, autenticar, bad, db, json, localizarEmpresa, localizarMovimentacoes, dadosCobrancaEmpresa, problem,
  registrarLog, RE_COMPETENCIA, RE_PERIODO, sha256hex,
} from "../_shared/robo-faturamento.ts";

const FUNCAO = "robo-listar-anexos-faturamento";

export async function handler(req: Request): Promise<Response> {
  const cidIn = req.headers.get("X-Correlation-Id");
  const correlationId = cidIn && cidIn.length <= 100 ? cidIn : crypto.randomUUID();
  const log: Record<string, unknown> = { funcao: FUNCAO, correlation_id: correlationId };
  try {
    if (req.method !== "GET") throw new ApiError(405, "METODO_NAO_PERMITIDO", "Método não permitido", "Somente GET");
    const url = await autenticar(req, FUNCAO, await sha256hex(""));
    const q = url.searchParams;
    const codigo = q.get("codigo_contrato")?.trim();
    const competencia = q.get("competencia_movimentacao");
    const periodo = q.get("periodo") || null;
    const cnpjRaw = q.get("cnpj");
    Object.assign(log, { codigo_contrato: codigo ?? null, competencia_movimentacao: competencia, periodo });
    if (!codigo || codigo.length > 100) throw bad("codigo_contrato é obrigatório");
    if (!competencia || !RE_COMPETENCIA.test(competencia)) throw bad("competencia_movimentacao no formato YYYY-MM");
    if (periodo && !RE_PERIODO.test(periodo)) throw bad("periodo no formato DD-DD");
    const cnpj = cnpjRaw ? cnpjRaw.replace(/\D/g, "") : null;

    const empresa = await localizarEmpresa(codigo, cnpj);
    const movs = await localizarMovimentacoes(empresa.id, competencia, periodo);
    if (movs.length === 0) throw new ApiError(404, "MOVIMENTACAO_NAO_ENCONTRADA", "Não encontrado", "Nenhuma movimentação nessa competência");

    const { data, error } = await db().from("anexos_financeiro")
      .select("id, financeiro_movimentacao_id, nome_arquivo, created_at, origem, lote, competencia_cobranca, tamanho_bytes, relatorio_fonte_id")
      .in("financeiro_movimentacao_id", movs.map((m) => m.id)).order("created_at");
    if (error) throw new ApiError(500, "ERRO_INTERNO", "Erro interno", "Falha ao consultar anexos");
    const cobranca = await dadosCobrancaEmpresa(empresa.id);
    const resp = {
      data: movs.map((m) => ({
        financeiro_movimentacao_id: m.id, periodo: m.periodo,
        ...cobranca,
        anexos: ((data ?? []) as any[]).filter((a) => a.financeiro_movimentacao_id === m.id).map((a) => ({
          id: a.id, nome: a.nome_arquivo, data: a.created_at, origem: a.origem,
          tipo: a.relatorio_fonte_id ? "relatorio_cliente" : "original",
          lote: a.lote, competencia_cobranca: a.competencia_cobranca, tamanho_bytes: a.tamanho_bytes,
        })),
      })),
    };
    await registrarLog({ ...log, status_http: 200, resultado: "LISTADO" });
    return json(resp, correlationId);
  } catch (e) {
    const err = e instanceof ApiError ? e : new ApiError(500, "ERRO_INTERNO", "Erro interno", "Erro inesperado");
    if (!(e instanceof ApiError)) console.error(JSON.stringify({ nivel: "erro", erro: String(e), correlation_id: correlationId }));
    await registrarLog({ ...log, status_http: err.status, resultado: err.code });
    return problem(err, correlationId);
  }
}

if (import.meta.main) Deno.serve(handler);
