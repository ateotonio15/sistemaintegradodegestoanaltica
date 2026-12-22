import { describe, expect, it, vi } from 'vitest';
import ExcelJS from 'exceljs';
import { ehColunaCnpjPagador } from '@/lib/excel-coluna-pagador';
import { gerarRelatorioCliente, type ModoRelatorioCliente } from '@/lib/relatorio-cliente';
import { analisarExcelFinanceiroPorCnpj, analisarExcelFinanceiroPorPagador } from '@/lib/excel-analysis-utils';
import { formatarFaturamentoExcel } from '@/lib/faturamento-formatter';
import { adicionarExclusoesAoBruto, detectarCnpjsDePeriodo } from '@/lib/faturamento-exclusoes';
import { comporFaturamento } from '@/lib/nfse-central-validador-arquivos';

// Composição só lê Excel; PDF é exercitado pelos testes Deno do processador.
vi.mock('@/lib/pdf-analysis-utils', () => ({ analisarPdfFinanceiro: vi.fn(), extrairTextoPdf: vi.fn() }));

const aliases = ['Cod Pagador', 'cd_pagador', 'CNPJ', '  CÓD   pAgAdOr  ', ' CD_PAGADOR ', '  cNpJ  '];
const cnpj = '03519135000156';
async function original(alias: string, paraGeracao = false) {
  const w = new ExcelJS.Workbook();
  const d = w.addWorksheet('Detalhes');
  d.addRow(['Carteirinha', 'Família', 'Beneficiário', 'Titularidade', 'Tipo Cobrança', 'Valor', paraGeracao ? 'Módulo' : 'Plano', 'Pagador', 'Contrato', 'Competência', alias]);
  d.addRow(['C1', 'F1', 'Ana', 'Titular', 'Mensalidade', 100, 'Enfermaria', 'EMPRESA TESTE', '222', paraGeracao ? '01/12/2026' : '15/12/2026', cnpj]);
  if (paraGeracao) {
    const s = w.addWorksheet('Resumo');
    s.addRow(['Agrupamento', 'Grupo', 'Qtd. Vidas', 'Valor Total']);
    s.addRow(['Por Titularidade', 'Titular', 1, 100]);
  }
  return await w.xlsx.writeBuffer() as ArrayBuffer;
}
async function carregar(bytes: ArrayBuffer | Uint8Array) {
  const w = new ExcelJS.Workbook(); await w.xlsx.load(bytes as unknown as ExcelJS.Buffer); return w;
}
function conteudo(w: ExcelJS.Workbook) {
  return w.worksheets.map(ws => ({ nome: ws.name, linhas: Array.from({ length: ws.rowCount }, (_, i) =>
    (ws.getRow(i + 1).values as unknown[]).map(v => ehColunaCnpjPagador(v) ? 'CNPJ' : v)) }));
}
function bytesBlob(blob: Blob): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => { const f = new FileReader(); f.onerror = reject;
    f.onload = () => resolve(f.result as ArrayBuffer); f.readAsArrayBuffer(blob); });
}

describe.each(aliases)('coluna do pagador: %s', alias => {
  it.each<ModoRelatorioCliente>(['nao-prorata', 'prorata', 'taxa-adesao'])('gera %s com os mesmos dados, abas e totais do arquivo antigo', async modo => {
    const atual = await gerarRelatorioCliente(new Uint8Array(await original(alias, true)), modo);
    const antigo = await gerarRelatorioCliente(new Uint8Array(await original('cd_pagador', true)), modo);
    expect(atual.totalOriginal).toBe(100); expect(atual.totalRelatorio).toBe(100);
    expect(atual.nome).toBe(antigo.nome);
    expect(conteudo(await carregar(atual.bytes))).toEqual(conteudo(await carregar(antigo.bytes)));
    const blocos = await analisarExcelFinanceiroPorCnpj(atual.bytes.buffer as ArrayBuffer);
    expect(blocos).toHaveLength(1); expect(blocos[0].cnpj).toBe(cnpj);
  });
  it('identifica o CNPJ no Financeiro individual, em lote e na composição da Central', async () => {
    const dados = await original(alias);
    const blocos = await analisarExcelFinanceiroPorCnpj(dados);
    expect(blocos).toHaveLength(1); expect(blocos[0].cnpj).toBe(cnpj);
    expect(blocos[0].enfermaria.total).toBe(100);
    const individual = await analisarExcelFinanceiroPorPagador(dados, { cnpj });
    expect(individual.enfermaria.total).toBe(100);
    const outro = await analisarExcelFinanceiroPorPagador(dados, { cnpj: '12345678000190' });
    expect(outro.enfermaria.total).toBe(0);
    const central = await comporFaturamento([{ id: '1', nome: 'MENSALIDADE_1_detalhes.xlsx', dados }], cnpj);
    expect(central.ambiguidade).toBeNull(); expect(central.bloco?.cnpj).toBe(cnpj);
    expect(central.bloco?.enfermaria.total).toBe(100);
  });
  it('formata o faturamento preservando cabeçalho e CNPJ como texto', async () => {
    const { blob } = await formatarFaturamentoExcel(await original(alias), 'nao_prorata');
    const w = await carregar(await bytesBlob(blob)); const ws = w.getWorksheet('RELATORIO BENEFICIARIOS')!;
    const coluna = (ws.getRow(1).values as unknown[]).findIndex(ehColunaCnpjPagador);
    // O formatador já remove espaços nas pontas ao ler todos os cabeçalhos.
    expect(ws.getRow(1).getCell(coluna).value).toBe(alias.trim());
    expect(ws.getRow(2).getCell(coluna).value).toBe(cnpj);
    expect(ws.getColumn(coluna).numFmt).toBe('@');
  });
  it('detecta período e mantém o CNPJ ao adicionar exclusões', async () => {
    const dados = await original(alias);
    expect(detectarCnpjsDePeriodo(dados).map(p => p.digits)).toEqual([cnpj]);
    const e = new ExcelJS.Workbook(); const ws = e.addWorksheet('Exclusões');
    ws.addRow(['Beneficiário', 'Subestipulante', 'Plano', 'Dt rescisão']);
    ws.addRow(['Bia', 'EMPRESA TESTE', 'Enfermaria', '20/12/2026']);
    const merged = await carregar(await adicionarExclusoesAoBruto(dados, await e.xlsx.writeBuffer() as ArrayBuffer));
    const d = merged.worksheets[0];
    const coluna = (d.getRow(1).values as unknown[]).findIndex(ehColunaCnpjPagador);
    expect(d.getRow(1).getCell(coluna).value).toBe(alias);
    expect(d.getRow(d.rowCount).getCell(coluna).value).toBe(cnpj);
  });
});

it('não confunde o nome do pagador nem outra coluna de código com o CNPJ', () => {
  for (const h of ['Pagador', 'Cod Contrato', 'CPF', 'Nome Pagador']) expect(ehColunaCnpjPagador(h)).toBe(false);
});