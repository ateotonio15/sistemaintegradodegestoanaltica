// Robô externo anexa o Excel da mensalidade na aba Financeiro, como a tela "Editar movimentação".
// Servidor-a-servidor (HMAC, sem CORS). Não altera a siga-api.
import {
  ApiError, autenticar, bad, db, json, localizarEmpresa, localizarMovimentacoes, problem,
  registrarLog, RE_COMPETENCIA, RE_PERIODO, sha256hex,
} from "../_shared/robo-faturamento.ts";

import { gerarEAnexarRelatorio } from "../_shared/gerar-relatorio-cliente.ts";

const FUNCAO = "robo-anexar-faturamento";
const MAX_BYTES = 10 * 1024 * 1024;
const MAX_BODY = MAX_BYTES + 64 * 1024;
const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const ORIGEM = "Robô de faturamento";

function campo(f: FormData, nome: string, obrigatorio = true): string | null {
  const v = f.get(nome);
  if (v === null || v === "") { if (obrigatorio) throw bad(`${nome} é obrigatório`); return null; }
  if (typeof v !== "string") throw bad(`${nome} deve ser texto`);
  const t = v.trim();
  if (t.length > 100) throw bad(`${nome} muito longo`);
  return t;
}

/** Hash de anexos .xlsx já existentes na movimentação (usa o hash gravado ou calcula baixando). */
async function existeDuplicado(movId: string, hash: string): Promise<{ id: string; nome_arquivo: string } | null> {
  const { data, error } = await db().from("anexos_financeiro")
    .select("id, nome_arquivo, storage_path, bucket, conteudo_sha256")
    .eq("financeiro_movimentacao_id", movId);
  if (error) throw new ApiError(500, "ERRO_INTERNO", "Erro interno", "Falha ao consultar anexos");
  for (const a of (data ?? []) as any[]) {
    if (!/\.xlsx$/i.test(a.nome_arquivo ?? "") && !/\.xlsx$/i.test(a.storage_path ?? "")) continue;
    let h = a.conteudo_sha256 as string | null;
    if (!h) {
      const { data: blob } = await db().storage.from(a.bucket || "anexos-financeiro").download(a.storage_path);
      if (!blob) continue;
      h = await sha256hex(new Uint8Array(await blob.arrayBuffer()));
    }
    if (h === hash) return { id: a.id, nome_arquivo: a.nome_arquivo };
  }
  return null;
}

async function grupoAtivo(empresaId: string): Promise<string | null> {
  const { data } = await db().from("grupos_financeiros_contratos").select("grupo_id")
    .eq("empresa_id", empresaId).eq("ativo", true).maybeSingle();
  return (data as any)?.grupo_id ?? null;
}

export async function handler(req: Request): Promise<Response> {
  const cidIn = req.headers.get("X-Correlation-Id");
  const correlationId = cidIn && cidIn.length <= 100 ? cidIn : crypto.randomUUID();
  const log: Record<string, unknown> = { funcao: FUNCAO, correlation_id: correlationId };
  try {
    if (req.method !== "POST") throw new ApiError(405, "METODO_NAO_PERMITIDO", "Método não permitido", "Somente POST");
    const len = Number(req.headers.get("Content-Length") ?? "0");
    if (len > MAX_BODY) throw new ApiError(413, "ARQUIVO_GRANDE", "Arquivo muito grande", "Limite de 10 MB");
    const raw = new Uint8Array(await req.arrayBuffer());
    if (raw.byteLength > MAX_BODY) throw new ApiError(413, "ARQUIVO_GRANDE", "Arquivo muito grande", "Limite de 10 MB");
    await autenticar(req, FUNCAO, await sha256hex(raw));

    const ct = req.headers.get("Content-Type") ?? "";
    if (!ct.toLowerCase().startsWith("multipart/form-data")) throw bad("Content-Type deve ser multipart/form-data");
    let form: FormData;
    try { form = await new Response(raw, { headers: { "Content-Type": ct } }).formData(); }
    catch { throw bad("Corpo multipart inválido"); }

    const codigo = campo(form, "codigo_contrato");
    const cnpjCampo = campo(form, "cnpj");
    const competencia = campo(form, "competencia_movimentacao");
    if (!codigo || !cnpjCampo || !competencia) throw bad("Campos obrigatórios ausentes");
    const cnpj = cnpjCampo.replace(/\D/g, "");
    const periodo = campo(form, "periodo", false);
    const compCobranca = campo(form, "competencia_cobranca");
    const lote = campo(form, "lote");
    if (!compCobranca || !lote) throw bad("Campos obrigatórios ausentes");
    Object.assign(log, { codigo_contrato: codigo, competencia_movimentacao: competencia, periodo, lote });
    if (cnpj.length !== 14) throw bad("cnpj deve ter 14 dígitos");
    if (!RE_COMPETENCIA.test(competencia)) throw bad("competencia_movimentacao no formato YYYY-MM");
    if (!RE_COMPETENCIA.test(compCobranca)) throw bad("competencia_cobranca no formato YYYY-MM");
    if (periodo && !RE_PERIODO.test(periodo)) throw bad("periodo no formato DD-DD");

    const arquivo = form.get("arquivo");
    if (!(arquivo instanceof File)) throw bad("arquivo é obrigatório");
    const nome = arquivo.name.replace(/[\\/]/g, "_").slice(0, 200);
    if (!/\.xlsx$/i.test(nome)) throw new ApiError(415, "TIPO_NAO_ACEITO", "Tipo não aceito", "Somente arquivos .xlsx");
    if (arquivo.size === 0) throw bad("arquivo vazio");
    if (arquivo.size > MAX_BYTES) throw new ApiError(413, "ARQUIVO_GRANDE", "Arquivo muito grande", "Limite de 10 MB");
    const bytes = new Uint8Array(await arquivo.arrayBuffer());
    if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new ApiError(415, "TIPO_NAO_ACEITO", "Tipo não aceito", "O conteúdo não é um .xlsx válido");

    const empresa = await localizarEmpresa(codigo, cnpj);
    const movs = await localizarMovimentacoes(empresa.id, competencia, periodo);
    if (movs.length === 0) throw new ApiError(404, "MOVIMENTACAO_NAO_ENCONTRADA", "Não encontrado", "Nenhuma movimentação nessa competência" + (periodo ? " e período" : ""));
    if (movs.length > 1) throw new ApiError(409, "MOVIMENTACAO_AMBIGUA", "Conflito", "Mais de uma movimentação; informe o periodo", { periodos: movs.map((m) => m.periodo) });
    const mov = movs[0];
    log.financeiro_movimentacao_id = mov.id;

    const hash = await sha256hex(bytes);
    const dup = await existeDuplicado(mov.id, hash);
    if (dup) throw new ApiError(409, "ANEXO_DUPLICADO", "Conflito", "Já existe anexo .xlsx com o mesmo conteúdo nessa movimentação", { anexo_id: dup.id });

    // Mesmo caminho de buildStoragePath (src/lib/financeiro-utils.ts)
    const path = `${mov.empresa_id}/${mov.id}/${crypto.randomUUID()}.xlsx`;
    const { error: upErr } = await db().storage.from("anexos-financeiro")
      .upload(path, bytes, { contentType: XLSX_MIME, upsert: false });
    if (upErr) throw new ApiError(500, "FALHA_ARMAZENAMENTO", "Erro interno", "Falha ao gravar o arquivo");

    const grupoId = await grupoAtivo(mov.empresa_id);
    const { data: ins, error: insErr } = await db().from("anexos_financeiro").insert({
      financeiro_movimentacao_id: mov.id,
      nome_arquivo: nome,
      storage_path: path,
      mime_type: XLSX_MIME,
      tamanho_bytes: bytes.byteLength,
      uploaded_by: null,
      origem: ORIGEM,
      lote,
      competencia_cobranca: compCobranca,
      conteudo_sha256: hash,
      ...(grupoId ? { grupo_id: grupoId, compartilhado_grupo: true, contrato_origem_id: mov.id } : {}),
    }).select("id").single();
    if (insErr || !ins) {
      await db().storage.from("anexos-financeiro").remove([path]);
      throw new ApiError(422, "BLOQUEADO_PELO_SIGA", "Gravação bloqueada", insErr?.message ?? "O SIGA recusou o anexo");
    }
    log.anexo_id = ins.id;

    let relatorioId: string | null = null;
    let motivoRelatorio: string | null = null;
    try {
      const gerado = await gerarEAnexarRelatorio(db(), ins.id, null);
      relatorioId = gerado.relatorio_id;
    } catch (e) {
      motivoRelatorio = e instanceof Error ? e.message : "Falha ao gerar relatório do cliente.";
    }
    const { data: status } = await db().rpc("robo_status_faturamento", { p_mov: mov.id });
    const body = {
      anexo_id: ins.id, financeiro_movimentacao_id: mov.id, periodo: mov.periodo,
      relatorio_id: relatorioId, motivo_nao_gerado: motivoRelatorio,
      status_faturamento: status ?? null, competencia_cobranca: compCobranca, lote,
      compartilhado_grupo: !!grupoId, correlation_id: correlationId,
    };
    await registrarLog({ ...log, status_http: 201, resultado: relatorioId ? "ANEXADO_COM_RELATORIO" : "ANEXADO" });
    return json(body, correlationId, 201);
  } catch (e) {
    const err = e instanceof ApiError ? e : new ApiError(500, "ERRO_INTERNO", "Erro interno", "Erro inesperado");
    if (!(e instanceof ApiError)) console.error(JSON.stringify({ nivel: "erro", erro: String(e), correlation_id: correlationId }));
    await registrarLog({ ...log, status_http: err.status, resultado: err.code });
    return problem(err, correlationId);
  }
}

if (import.meta.main) Deno.serve(handler);
