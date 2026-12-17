import { describe, it, expect } from 'vitest';
import ExcelJS from 'exceljs';
import { gerarRelatorioCliente, TotalDivergenteErro } from '../lib/relatorio-cliente';
const headers = ['Carteirinha','Família','Beneficiário','Titularidade','Tipo Cobrança','Valor','Módulo','Pagador','Contrato','Competência','cd_pagador','Rescisão'];
const l = (tipo: string, valor: number, cart = 'C1', modulo = 'Master') => [cart,'1','Ana','Titular',tipo,valor,modulo,'DISTRIBUIDORA LOPES LTDA','265','01/11/2026','8996956000105',''];
async function gerar(rows: unknown[][]) {
  const w = new ExcelJS.Workbook(); const d = w.addWorksheet('Detalhes'); d.addRow(headers); rows.forEach(r => d.addRow(r));
  const s = w.addWorksheet('Resumo'); s.addRow(['Agrupamento','Grupo','Qtd. Vidas','Valor Total']); s.addRow(['Por Titularidade','Titular',1,1]);
  const r = await gerarRelatorioCliente(new Uint8Array(await w.xlsx.writeBuffer()), 'taxa-adesao');
  const o = new ExcelJS.Workbook(); await o.xlsx.load(r.bytes as unknown as ExcelJS.Buffer);
  const tipos = (ws: ExcelJS.Worksheet) => Array.from({ length: ws.rowCount - 1 }, (_, i) => ws.getRow(i + 2).getCell(5).value);
  return { r, d: o.getWorksheet('RELATORIO BENEFICIARIOS')!, s: o.getWorksheet('RESUMO')!, tipos };
}
describe('relatório do cliente taxa de adesão', () => {
  it('inclusão de valor igual à pós-prazo sem mensalidade vira mensalidade; inclusões viram taxa de adesão', async () => {
    const { d, tipos } = await gerar([l('Inclusão Pós-Prazo',300,'N1'), l('Inclusão de Valor',300,'N1'), l('Bonificação',-180,'N1')]);
    expect(tipos(d)).toEqual(['Taxa de Adesão','Mensalidade']); expect(d.getRow(2).getCell(6).value).toBe(120);
  });
  it('inclusão de valor com mensalidade soma e some', async () => {
    const { d } = await gerar([l('Mensalidade',80), l('Inclusão de Valor',20)]);
    expect(d.rowCount).toBe(2); expect(d.getRow(2).getCell(6).value).toBe(100);
  });
  it('inclusão de valor diferente da pós-prazo e sem mensalidade permanece', async () => {
    const { tipos, d } = await gerar([l('Inclusão Pós-Prazo',300,'N1'), l('Inclusão de Valor',150,'N1')]);
    expect(tipos(d)).toEqual(['Taxa de Adesão','Inclusão de Valor']);
  });
  it('reajuste soma na mensalidade criada pela inclusão de valor', async () => {
    const { d, r } = await gerar([l('Inclusão Pós-Prazo',300,'N1'), l('Inclusão de Valor',300,'N1'), l('Reajuste - Variação de Custo',10,'N1')]);
    expect(d.rowCount).toBe(3); expect(r.quantidadeMensalidade).toBe(1); expect(d.getRow(3).getCell(6).value).toBe(310);
  });
  it('resumo: módulos, Taxa de Adesão líquida sem Bonificação e Total Geral com todos os valores', async () => {
    const { s, r } = await gerar([l('Mensalidade',100,'C1'), l('Mensalidade',100,'C2'), l('Bonificação',-60,'N1'), l('Inclusão',100,'N1'), l('Inclusão Pós-Prazo',100,'N2')]);
    const linhas = Array.from({ length: s.rowCount }, (_, i) => s.getRow(i + 1).values as unknown[]).filter(v => v.length);
    expect(linhas.map(v => v[2])).toEqual(['Grupo','Master','Taxa de Adesão','',undefined]);
    expect(linhas[2][3]).toBe(2); expect(linhas[2][5]).toBe(140);
    expect(linhas[3][1]).toBe('Total Geral'); expect(linhas[3][3]).toBe(2); expect(linhas[3][5]).toBe(340);
    expect(r.totalRelatorio).toBe(r.totalOriginal);
  });
  it('bonificação sem taxa de adesão na mesma carteirinha permanece', async () => {
    const { tipos, d } = await gerar([l('Mensalidade',100,'C1'), l('Bonificação',-60,'N9'), l('Inclusão',314,'N1')]);
    expect(tipos(d)).toEqual(['Mensalidade','Bonificação','Taxa de Adesão']); expect(d.getRow(4).getCell(6).value).toBe(314);
  });
  it('não aplica regras de outros tipos: pós-prazo não vira mensalidade', async () => {
    const { tipos, d } = await gerar([l('Inclusão Pós-Prazo',50)]);
    expect(tipos(d)).toEqual(['Taxa de Adesão']);
  });
  it('TotalDivergenteErro existe para a conferência', () => { expect(new TotalDivergenteErro(1,2)).toBeInstanceOf(Error); });
});
