// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { anexarRelatoriosFechamento, salvarAnexoFechamento } from '../../supabase/functions/_shared/fechamento-anexos';
import type { AnexoEnviado, DestinoEnvio } from '../../supabase/functions/_shared/envios-empresa';

const destino = (contrato: string): DestinoEnvio => ({ movimentacaoId: `mov-${contrato}`, empresaId: `emp-${contrato}`, contrato, competencia: '2026-12', periodo: '01-05' });
const arquivos = (contrato: string): AnexoEnviado[] => ['pdf', 'xlsx'].map(tipo => ({ contrato, tipo: tipo as 'pdf' | 'xlsx', nome: `Vidas_Contrato_${contrato}_.${tipo}`, mime: tipo === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', conteudo: new Uint8Array([1, 2, 3]) }));

describe('relatórios atualizados no fechamento sem OK', () => {
  it('anexa PDF e Excel de cada contrato antes de continuar para e-mail e data', async () => {
    const ordem: string[] = [];
    await anexarRelatoriosFechamento([...arquivos('2486'), ...arquivos('222')], new Map(['2486', '222'].map(c => [c, destino(c)])), async (a, d) => { ordem.push(`${d.movimentacaoId}:${a.tipo}`); });
    ordem.push('email', 'data');
    expect(ordem).toEqual(['mov-2486:pdf','mov-2486:xlsx','mov-222:pdf','mov-222:xlsx','email','data']);
  });
  it('falha em anexo impede continuar e preencher Financeiro', async () => {
    const continuar = vi.fn();
    await expect((async () => { await anexarRelatoriosFechamento(arquivos('2486'), new Map([['2486', destino('2486')]]), async () => { throw new Error('Falha no upload'); }); continuar(); })()).rejects.toThrow('Falha no upload');
    expect(continuar).not.toHaveBeenCalled();
  });
  it('exige os dois formatos inclusive para membros do grupo antes de anexar', async () => {
    const salvar = vi.fn();
    await expect(anexarRelatoriosFechamento([...arquivos('2486'), arquivos('222')[0]], new Map(['2486','222'].map(c => [c, destino(c)])), salvar)).rejects.toThrow(/PDF e Excel/);
    expect(salvar).not.toHaveBeenCalled();
  });
  it('bloqueia relatório de outro contrato antes da primeira gravação', async () => {
    const salvar = vi.fn();
    const docs = arquivos('2486'); docs[1].nome = 'Vidas_Contrato_2472_.xlsx';
    await expect(anexarRelatoriosFechamento(docs, new Map([['2486', destino('2486')]]), salvar)).rejects.toThrow(/outro contrato/);
    expect(salvar).not.toHaveBeenCalled();
  });

  function ambiente(igual = false, anexado = false, falharInsert = false) {
    const a = arquivos('2486')[0];
    const upload = vi.fn(async (_path: string, _bytes: Uint8Array, _options: unknown) => ({ error: null }));
    const remove = vi.fn(async () => ({ error: null }));
    const insert = vi.fn(async () => ({ error: falharInsert ? new Error('insert falhou') : null }));
    const rpc = vi.fn(async () => ({ data: 'nova-versao', error: null }));
    const storage = { from: () => ({ upload, remove, download: async () => ({ data: new Blob([igual ? new Uint8Array([1,2,3]) : new Uint8Array([9])]), error: null }) }) };
    const from = (tabela: string) => {
      const result = tabela === 'envios_empresa_arquivos'
        ? { data: { id: 'atual', bucket: 'arquivos-envios', storage_path: 'anterior', nome_arquivo: a.nome }, error: null }
        : { data: anexado ? [{ repositorio_envio_id: 'atual', nome_arquivo: a.nome, storage_path: 'anexo' }] : [], error: null };
      const chain: any = { select: () => chain, eq: () => chain, is: () => chain, ilike: () => chain, order: () => chain, limit: () => chain, maybeSingle: async () => result, insert, then: (resolve: any) => Promise.resolve(result).then(resolve) };
      return chain;
    };
    return { a, admin: { storage, rpc }, client: { storage, from }, upload, insert, rpc, remove };
  }
  it('versão diferente é preservada e os bytes atualizados são anexados com origem vinculada', async () => {
    const s = ambiente();
    await salvarAnexoFechamento(s.admin, s.client, 'usuario', s.a, destino('2486'));
    expect(s.rpc).toHaveBeenCalledWith('registrar_documento_fechamento', expect.objectContaining({ p_substituir: true, p_movimentacao: 'mov-2486', p_tamanho: 3 }));
    expect(s.upload).toHaveBeenCalledTimes(2);
    expect(s.upload.mock.calls[1][1]).toEqual(s.a.conteudo);
    expect(s.insert).toHaveBeenCalledWith(expect.objectContaining({ movimentacao_id: 'mov-2486', repositorio_envio_id: 'nova-versao', origem_importacao: 'API' }));
  });
  it('repetição dos mesmos documentos não cria versões ou anexos duplicados', async () => {
    const s = ambiente(true, true);
    await salvarAnexoFechamento(s.admin, s.client, 'usuario', s.a, destino('2486'));
    expect(s.rpc).not.toHaveBeenCalled(); expect(s.upload).not.toHaveBeenCalled(); expect(s.insert).not.toHaveBeenCalled();
  });
  it('falha da gravação do anexo remove apenas o upload novo e interrompe o fechamento', async () => {
    const s = ambiente(true, false, true);
    await expect(salvarAnexoFechamento(s.admin, s.client, 'usuario', s.a, destino('2486'))).rejects.toThrow('insert falhou');
    expect(s.remove).toHaveBeenCalledTimes(1);
    expect(s.rpc).not.toHaveBeenCalled();
  });
});