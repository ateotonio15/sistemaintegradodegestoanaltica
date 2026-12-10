import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { gerarRelatorioCliente, modoRelatorioCliente, ehRelatorioCliente, TotalDivergenteErro } from './relatorio-cliente.generated.js';
export class RelatorioErro extends Error { constructor(public code: string, msg: string, public extra?: Record<string, unknown>) { super(msg); } }
export async function gerarEAnexarRelatorio(db: SupabaseClient, fonteId: string, usuario: string | null) {
  const { data: fonte, error } = await db.from('anexos_financeiro').select('*').eq('id',fonteId).single();
  if(error || !fonte) throw new RelatorioErro('ANEXO_NAO_ENCONTRADO','Anexo original não encontrado.');
  if(ehRelatorioCliente(fonte) || !/\.xlsx$/i.test(fonte.nome_arquivo)) throw new RelatorioErro('NAO_XLSX','Selecione o Excel original da mensalidade.');
  const { data: mov, error: em } = await db.from('financeiro_movimentacoes').select('id,empresa_id').eq('id',fonte.financeiro_movimentacao_id).single();
  if(em || !mov) throw new Error('Movimentação não encontrada.');
  const { data: empresa, error: ee } = await db.from('empresas').select('tipo_financeiro').eq('id',mov.empresa_id).single();
  if(ee || !empresa) throw new Error('Não foi possível consultar o tipo do contrato.');
  const modo = modoRelatorioCliente(empresa.tipo_financeiro);
  if(!modo) throw new RelatorioErro('CONTRATO_NAO_SUPORTADO','Geração disponível somente para contratos NÃO-PRORATA, INCLUSÃO, INCLUSÃO/EXCLUSÃO e TAXA ADESÃO.');
  if(fonte.tamanho_bytes > 10*1024*1024) throw new Error('Limite de 10 MB para o Excel original.');
  const { data: blob, error: eb } = await db.storage.from(fonte.bucket || 'anexos-financeiro').download(fonte.storage_path);
  if(eb || !blob) throw new Error('Não foi possível baixar o Excel original.');
  let rel;
  try { rel = await gerarRelatorioCliente(new Uint8Array(await blob.arrayBuffer()), modo); }
  catch (e) {
    if (e instanceof TotalDivergenteErro) throw new RelatorioErro('TOTAL_DIVERGENTE', e.message, { total_original: e.totalOriginal, total_relatorio: e.totalRelatorio }); const m = e instanceof Error ? e.message : String(e); throw new RelatorioErro(/não se anulam/.test(m) ? 'TOTAIS_DIVERGENTES' : 'EXCEL_INVALIDO', m); }
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',rel.bytes)),x=>x.toString(16).padStart(2,'0')).join('');
  const path = `${mov.empresa_id}/${mov.id}/${crypto.randomUUID()}.xlsx`;
  const { error: up } = await db.storage.from('anexos-financeiro').upload(path,rel.bytes,{contentType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',upsert:false});
  if(up) throw new Error('Não foi possível armazenar o relatório.');
  const { data: saved, error: es } = await db.rpc('gravar_relatorio_cliente',{p_fonte:fonteId,p_path:path,p_nome:rel.nome,p_tamanho:rel.bytes.byteLength,p_hash:hash,p_usuario:usuario});
  if(es || !saved) { await db.storage.from('anexos-financeiro').remove([path]); throw new Error(es?.message ?? 'Não foi possível anexar o relatório.'); }
  if(saved.storage_anterior && saved.storage_anterior !== path) await db.storage.from('anexos-financeiro').remove([saved.storage_anterior]);
  return {relatorio_id:saved.relatorio_id,nome_arquivo:rel.nome,total_original:rel.totalOriginal,total_relatorio:rel.totalRelatorio,quantidade_mensalidade:rel.quantidadeMensalidade,substituiu_anterior:!!saved.storage_anterior};
}
