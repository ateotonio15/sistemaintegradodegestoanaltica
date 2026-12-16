// Remove o Excel original da mensalidade depois que o relatório do cliente e a nota fiscal já estão na movimentação.
// Servidor-a-servidor (HMAC, sem CORS). Não altera status, nota fiscal, boleto nem a fila de NFS-e.
import {
  ApiError, autenticar, bad, db, json, problem, registrarLog, resolverUsuarioFaturamento, sha256hex,
} from "../_shared/robo-faturamento.ts";

const FUNCAO = "faturamento-excluir-anexo";
const BUCKET_PADRAO = "anexos-financeiro";
const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RE_ORIGINAL = /^MENSALIDADE_\d+_detalhes\.xlsx$/i;
const ORIGEM_RELATORIO = "relatório do cliente (gerado)";
const ORIGEM_NOTA = "central_nfse";

type Anexo = {
  id: string;
  financeiro_movimentacao_id: string | null;
  nome_arquivo: string | null;
  storage_path: string | null;
  bucket: string | null;
  origem: string | null;
  relatorio_fonte_id: string | null;
  compartilhado_grupo: boolean | null;
};

/** Já existe relatório do cliente na mesma movimentação? */
async function temRelatorioDoCliente(movId: string): Promise<boolean> {
  const { data, error } = await db().from("anexos_financeiro")
    .select("id").eq("financeiro_movimentacao_id", movId).not("relatorio_fonte_id", "is", null);
  if (error) throw new ApiError(500, "ERRO_INTERNO", "Erro interno", "Falha ao consultar os anexos");
  return (data ?? []).length > 0;
}

/** A nota fiscal já está anexada à movimentação (PDF da Central ou recebimento vinculado)? */
async function temNotaFiscal(movId: string): Promise<boolean> {
  const { data: anexos, error } = await db().from("anexos_financeiro")
    .select("id").eq("financeiro_movimentacao_id", movId).eq("origem", ORIGEM_NOTA);
  if (error) throw new ApiError(500, "ERRO_INTERNO", "Erro interno", "Falha ao consultar os anexos");
  if ((anexos ?? []).length > 0) return true;
  const { data: recebimentos, error: err2 } = await db().from("nfse_recebimentos")
    .select("id").eq("movimentacao_destino_id", movId).eq("estado", "vinculado");
  if (err2) throw new ApiError(500, "ERRO_INTERNO", "Erro interno", "Falha ao consultar as notas recebidas");
  return (recebimentos ?? []).length > 0;
}

/** Status de faturamento atual, somente leitura, o mesmo da tela e da API. */
async function statusMovimentacao(movId: string): Promise<string | null> {
  const { data, error } = await db().rpc("robo_status_faturamento", { p_mov: movId });
  if (error) throw new ApiError(500, "ERRO_INTERNO", "Erro interno", "Falha ao consultar o status da movimentação");
  return typeof data === "string" ? data : null;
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
    await resolverUsuarioFaturamento();

    let corpo: unknown;
    try { corpo = JSON.parse(new TextDecoder().decode(raw)); } catch { throw bad("JSON inválido"); }
    const anexoId = (corpo as { anexo_id?: unknown } | null)?.anexo_id;
    if (typeof anexoId !== "string" || !RE_UUID.test(anexoId)) throw bad("anexo_id deve ser um UUID");
    log.anexo_id = anexoId;

    const { data, error } = await db().from("anexos_financeiro")
      .select("id, financeiro_movimentacao_id, nome_arquivo, storage_path, bucket, origem, relatorio_fonte_id, compartilhado_grupo")
      .eq("id", anexoId);
    if (error) throw new ApiError(500, "ERRO_INTERNO", "Erro interno", "Falha ao consultar o anexo");
    const anexo = (data ?? [])[0] as Anexo | undefined;
    if (!anexo) throw new ApiError(404, "ANEXO_NAO_ENCONTRADO", "Anexo não encontrado", "Nenhum anexo com esse id");

    const nome = anexo.nome_arquivo ?? "";
    Object.assign(log, { nome_arquivo: nome, financeiro_movimentacao_id: anexo.financeiro_movimentacao_id });

    // 1. Só anexos originais: o relatório do cliente nunca sai por aqui.
    if (anexo.relatorio_fonte_id || (anexo.origem ?? "normal").toLowerCase() === ORIGEM_RELATORIO) {
      throw new ApiError(409, "NAO_PERMITIDO", "Conflito", "O relatório do cliente não pode ser excluído por esta função");
    }

    // 2. Só o Excel original da mensalidade, no padrão MENSALIDADE_<número>_detalhes.xlsx.
    if (!RE_ORIGINAL.test(nome)) {
      throw new ApiError(409, "NAO_PERMITIDO", "Conflito", "Só arquivos no padrão MENSALIDADE_<número>_detalhes.xlsx podem ser excluídos");
    }

    const movId = anexo.financeiro_movimentacao_id;
    if (!movId) throw new ApiError(409, "NAO_PERMITIDO", "Conflito", "O anexo não está vinculado a uma movimentação");

    // 3. Precisa haver relatório do cliente na mesma movimentação.
    if (!(await temRelatorioDoCliente(movId))) {
      throw new ApiError(409, "SEM_RELATORIO", "Conflito", "A movimentação ainda não tem o relatório do cliente anexado");
    }

    // 4. Precisa haver nota fiscal anexada à movimentação.
    if (!(await temNotaFiscal(movId))) {
      throw new ApiError(409, "SEM_NOTA_FISCAL", "Conflito", "A movimentação ainda não tem a nota fiscal anexada");
    }

    const statusAntes = await statusMovimentacao(movId);

    // 5. Mesmo caminho da lixeira da tela: tira o arquivo do bucket e depois a linha.
    //    O espelho em financeiro_arquivos e a fila de NFS-e reagem pelos próprios gatilhos.
    const bucket = anexo.bucket || BUCKET_PADRAO;
    if (anexo.storage_path) {
      const { error: rmErr } = await db().storage.from(bucket).remove([anexo.storage_path]);
      if (rmErr) log.remocao_armazenamento = "FALHOU";
    }

    const { error: delErr } = await db().from("anexos_financeiro").delete().eq("id", anexo.id);
    if (delErr) throw new ApiError(500, "ERRO_INTERNO", "Erro interno", "Falha ao excluir o anexo");

    const statusDepois = await statusMovimentacao(movId);
    await registrarLog({
      ...log,
      status_http: 200,
      resultado: "ANEXO_EXCLUIDO",
      compartilhado_grupo: anexo.compartilhado_grupo === true,
      status_antes: statusAntes,
      status_movimentacao: statusDepois,
    });

    return json({ ok: true, anexo_id: anexo.id, nome, status_movimentacao: statusDepois }, correlationId);
  } catch (e) {
    const err = e instanceof ApiError ? e : new ApiError(500, "ERRO_INTERNO", "Erro interno", "Erro inesperado");
    if (!(e instanceof ApiError)) console.error(JSON.stringify({ nivel: "erro", erro: String(e), correlation_id: correlationId }));
    await registrarLog({ ...log, status_http: err.status, resultado: err.code });
    return problem(err, correlationId);
  }
}

if (import.meta.main) Deno.serve(handler);
