import { ApiError, autenticar, bad, db, json, localizarEmpresa, problem, registrarLog, RE_COMPETENCIA, resolverUsuarioFaturamento, sha256hex } from './robo-faturamento.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function validarId(id: unknown): string {
  if (typeof id !== 'string' || !UUID.test(id)) throw bad('Identificador UUID inválido');
  return id;
}
export function filtros(url: URL) {
  const codigo = url.searchParams.get('codigo_contrato')?.trim();
  const competencia = url.searchParams.get('competencia_cobranca');
  const status = url.searchParams.get('status') ?? 'nao_cobrado';
  if (!codigo || codigo.length > 100) throw bad('codigo_contrato é obrigatório');
  if (competencia !== null && !RE_COMPETENCIA.test(competencia)) throw bad('competencia_cobranca no formato AAAA-MM');
  if (!['nao_cobrado', 'cobrado', 'todos'].includes(status)) throw bad('status inválido');
  return { codigo, competencia, status };
}
export function corpo(valor: unknown) {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) throw bad('Corpo JSON inválido');
  const b = valor as Record<string, unknown>;
  const id = validarId(b.retroativa_id);
  if (typeof b.lote !== 'string' || !b.lote.trim() || b.lote.length > 100) throw bad('lote é obrigatório');
  if (typeof b.seq_mensalidade !== 'string' || !b.seq_mensalidade.trim() || b.seq_mensalidade.length > 100) throw bad('seq_mensalidade é obrigatório');
  if (!Number.isSafeInteger(b.valor_centavos)) throw bad('valor_centavos deve ser inteiro em centavos');
  return { id, lote: b.lote, seq: b.seq_mensalidade, valor: b.valor_centavos as number };
}
async function paginas(criar: () => any): Promise<any[]> {
  const resultado: any[] = [];
  for (let inicio = 0; ; inicio += 500) {
    const { data, error } = await criar().range(inicio, inicio + 499);
    if (error) throw new ApiError(500, 'ERRO_INTERNO', 'Erro interno', 'Falha ao consultar cobranças');
    resultado.push(...(data ?? []));
    if ((data ?? []).length < 500) return resultado;
  }
}
export function apresentar(c: any, empresa: any, anexos: any[], beneficiarios: any[]) {
  const m = c.financeiro_movimentacoes;
  return {
    id: c.id, codigo_contrato: empresa.codigo_contrato, cnpj: (empresa.cnpj ?? '').replace(/\D/g, ''), empresa: empresa.nome,
    tipo: 'Retroativo', competencia_cobranca: c.competencia, competencia_movimentacao: m?.mes_referencia ?? null,
    periodo: m?.periodo ?? null, valor_centavos: c.valor_centavos, descricao: c.descricao ?? '',
    parcela_atual: null, parcelas_total: null, // Não existe parcelamento cadastrado nesta tabela.
    conferida: c.conferencia_status === 'confirmada', status_cobranca: c.confirmado ? 'cobrado' : 'nao_cobrado',
    divergente: c.conferencia_status === 'divergente' && !c.confirmado,
    anexos: anexos.filter(a => a.cobranca_retroativa_id === c.id).map(a => ({ id: a.id, nome: a.nome_arquivo, mime: a.mime_type, tamanho_bytes: a.tamanho_bytes })),
    ...(beneficiarios.length ? { beneficiarios: beneficiarios.map(b => ({ carteirinha: b.codigo_beneficiario ?? null, cpf: null, nome: b.beneficiario_nome, valor_centavos: b.valor_final_centavos ?? b.valor_calculado_centavos })) } : {}),
    criado_por_nome: c.profiles?.display_name ?? c.profiles?.username ?? null, criado_em: c.created_at,
  };
}
async function listar(url: URL, cid: string) {
  const f = filtros(url);
  const local = await localizarEmpresa(f.codigo, null);
  const { data: empresa, error } = await db().from('empresas').select('codigo_contrato,cnpj,nome').eq('id',local.id).single();
  if (error) throw new ApiError(500,'ERRO_INTERNO','Erro interno','Falha ao consultar empresa');
  const cobrancas = await paginas(() => {
    let q = db().from('cobrancas_retroativas').select('*,financeiro_movimentacoes(mes_referencia,periodo)').eq('empresa_id',local.id).order('id');
    if (f.competencia !== null) q = q.eq('competencia',f.competencia);
    if (f.status !== 'todos') q = q.eq('confirmado',f.status === 'cobrado');
    return q;
  });
  const data = [];
  for (const c of cobrancas) {
    const anexos = await paginas(() => db().from('anexos_financeiro').select('id,nome_arquivo,mime_type,tamanho_bytes,cobranca_retroativa_id').eq('cobranca_retroativa_id',c.id).order('id'));
    const beneficiarios = await paginas(() => db().from('cobrancas_retroativas_itens').select('codigo_beneficiario,beneficiario_nome,valor_final_centavos,valor_calculado_centavos').eq('cobranca_retroativa_id',c.id).order('id'));
    if (c.created_by) {
      const { data: perfil, error: erroPerfil } = await db().from('profiles').select('display_name,username').eq('user_id',c.created_by).maybeSingle();
      if (erroPerfil) throw new ApiError(500,'ERRO_INTERNO','Erro interno','Falha ao consultar autor');
      c.profiles = perfil;
    }
    data.push(apresentar(c,empresa,anexos,beneficiarios));
  }
  return json({data},cid);
}
async function baixar(url: URL, cid: string) {
  const id = validarId(url.searchParams.get('anexo_id'));
  const { data: a, error } = await db().from('anexos_financeiro').select('storage_path,bucket,nome_arquivo,mime_type').eq('id',id).maybeSingle();
  if (error) throw new ApiError(500,'ERRO_INTERNO','Erro interno','Falha ao consultar anexo');
  if (!a) throw new ApiError(404,'ANEXO_NAO_ENCONTRADO','Não encontrado','Anexo não encontrado');
  // Somente caminho e bucket cadastrados, nunca URL/caminho informado pelo chamador.
  const { data: arquivo, error: erroArquivo } = await db().storage.from(a.bucket || 'anexos-financeiro').download(a.storage_path);
  if (erroArquivo || !arquivo) throw new ApiError(500,'ERRO_DOWNLOAD','Falha no download','Não foi possível baixar o arquivo original');
  const nome = String(a.nome_arquivo).replace(/[\r\n"\\]/g,'_');
  return new Response(arquivo,{headers:{'Content-Type':a.mime_type || arquivo.type || 'application/octet-stream','Content-Disposition':`attachment; filename="${nome.replace(/[^\x20-\x7e]/g,'_')}"; filename*=UTF-8''${encodeURIComponent(nome)}`,'X-Correlation-Id':cid,'Cache-Control':'no-store'}});
}
async function marcar(raw: Uint8Array, req: Request, cid: string) {
  if (!(req.headers.get('Content-Type') ?? '').toLowerCase().startsWith('application/json')) throw bad('Content-Type deve ser application/json');
  let valor: unknown;
  try { valor = JSON.parse(new TextDecoder().decode(raw)); } catch { throw bad('JSON inválido'); }
  const b = corpo(valor);
  const usuario = await resolverUsuarioFaturamento();
  const { data, error } = await db().rpc('confirmar_retroativa_com_usuario',{p_id:b.id,p_usuario:usuario.user_id,p_lote:b.lote,p_seq_mensalidade:b.seq,p_valor_centavos:b.valor});
  if (error) throw new ApiError(422,'BLOQUEADO_PELO_SIGA','Gravação bloqueada','O SIGA recusou a confirmação');
  if (data?.code === 'RETROATIVA_NAO_ENCONTRADA') throw new ApiError(404,data.code,'Não encontrado','Cobrança retroativa não encontrada');
  if (data?.code === 'VALOR_DIVERGENTE') throw new ApiError(409,data.code,'Valor divergente','Valor informado diferente da cobrança',{valor_retroativa_centavos:data.valor_retroativa_centavos,valor_informado_centavos:data.valor_informado_centavos});
  if (!data?.retroativa_id) throw new ApiError(500,'ERRO_INTERNO','Erro interno','Não foi possível confirmar a cobrança');
  return json(data,cid);
}
export function criarHandler(funcao: string, method: 'GET' | 'POST') {
  return async (req: Request): Promise<Response> => {
    const recebido = req.headers.get('X-Correlation-Id');
    const cid = recebido && recebido.length <= 100 ? recebido : crypto.randomUUID();
    try {
      if (req.method !== method) throw new ApiError(405,'METODO_NAO_PERMITIDO','Método não permitido',`Somente ${method}`);
      const raw = method === 'POST' ? new Uint8Array(await req.arrayBuffer()) : new Uint8Array();
      if (raw.byteLength > 4096) throw bad('Corpo muito grande');
      const url = await autenticar(req,funcao,await sha256hex(raw));
      const resposta = funcao === 'robo-listar-retroativas' ? await listar(url,cid) : funcao === 'robo-baixar-anexo' ? await baixar(url,cid) : await marcar(raw,req,cid);
      await registrarLog({funcao,correlation_id:cid,status_http:resposta.status,resultado:'CONCLUIDO'});
      return resposta;
    } catch (e) {
      const erro = e instanceof ApiError ? e : new ApiError(500,'ERRO_INTERNO','Erro interno','Erro inesperado');
      await registrarLog({funcao,correlation_id:cid,status_http:erro.status,resultado:erro.code});
      return problem(erro,cid);
    }
  };
}
