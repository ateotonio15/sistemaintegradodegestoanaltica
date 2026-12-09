// Robô gera o relatório do cliente a partir de um anexo .xlsx (HMAC, sem CORS). Chamado logo após robo-anexar-faturamento.
import { ApiError, autenticar, bad, db, json, problem, registrarLog, resolverUsuarioFaturamento, sha256hex } from "../_shared/robo-faturamento.ts";
import { gerarEAnexarRelatorio, RelatorioErro } from "../_shared/gerar-relatorio-cliente.ts";

const FUNCAO = "robo-gerar-relatorio-cliente";
const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAPA: Record<string, [number, string]> = {
  ANEXO_NAO_ENCONTRADO: [404, "Anexo não encontrado"],
  NAO_XLSX: [415, "Anexo não é .xlsx"],
  CONTRATO_NAO_SUPORTADO: [422, "Contrato não suportado"],
  TOTAIS_DIVERGENTES: [422, "Totais divergentes"],
  TOTAL_DIVERGENTE: [422, "Total divergente"],
  EXCEL_INVALIDO: [422, "Excel fora do padrão"],
};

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
    let corpo: unknown;
    try { corpo = JSON.parse(new TextDecoder().decode(raw)); } catch { throw bad("JSON inválido"); }
    const anexoId = (corpo as { anexo_id?: unknown } | null)?.anexo_id;
    if (typeof anexoId !== "string" || !RE_UUID.test(anexoId)) throw bad("anexo_id deve ser um UUID");
    log.anexo_id = anexoId;
    let r;
    try { r = await gerarEAnexarRelatorio(db(), anexoId, usuario.user_id); }
    catch (e) {
      if (e instanceof RelatorioErro && MAPA[e.code]) {
        const [st, title] = MAPA[e.code];
        const m = /diferença de R\$ ([\d.,]+)/.exec(e.message);
        throw new ApiError(st, e.code, title, e.message, e.extra ?? (m ? { diferenca: m[1] } : undefined));
      }
      throw new ApiError(422, "BLOQUEADO_PELO_SIGA", "Gravação bloqueada", e instanceof Error ? e.message : "Falha ao gerar");
    }
    const body = {
      relatorio_anexo_id: r.relatorio_id, nome_arquivo: r.nome_arquivo,
      total_original: r.total_original, total_relatorio: r.total_relatorio,
      substituiu_anterior: r.substituiu_anterior, correlation_id: correlationId,
    };
    await registrarLog({ ...log, status_http: 201, resultado: r.substituiu_anterior ? "RELATORIO_SUBSTITUIDO" : "RELATORIO_GERADO" });
    return json(body, correlationId, 201);
  } catch (e) {
    const err = e instanceof ApiError ? e : new ApiError(500, "ERRO_INTERNO", "Erro interno", "Erro inesperado");
    if (!(e instanceof ApiError)) console.error(JSON.stringify({ nivel: "erro", erro: String(e), correlation_id: correlationId }));
    await registrarLog({ ...log, status_http: err.status, resultado: err.code });
    return problem(err, correlationId);
  }
}

if (import.meta.main) Deno.serve(handler);
