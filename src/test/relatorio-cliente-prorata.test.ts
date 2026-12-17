import { describe, it, expect } from 'vitest';
import ExcelJS from 'exceljs';
import { gerarRelatorioCliente, modoRelatorioCliente, TotalDivergenteErro } from '../lib/relatorio-cliente';
const headers = ['Carteirinha','Família','Beneficiário','Titularidade','Tipo Cobrança','Valor','Módulo','Pagador','Contrato','Competência','cd_pagador','Rescisão'];
const l = (tipo: string, valor: number, cart = 'C1', modulo = 'Enfermaria') => [cart,'1','Ana','Titular',tipo,valor,modulo,'DAIDO INDUSTRIA DE CORRENTES','673','01/12/2026','8996956000105',''];
async function gerar(rows: unknown[][]) {
  const w = new ExcelJS.Workbook(); const d = w.addWorksheet('Detalhes'); d.addRow(headers); rows.forEach(r => d.addRow(r));
  const s = w.addWorksheet('Resumo'); s.addRow(['Agrupamento','Grupo','Qtd. Vidas','Valor Total']); s.addRow(['Por Titularidade','Titular',1,1]);
  const r = await gerarRelatorioCliente(new Uint8Array(await w.xlsx.writeBuffer()), 'prorata');
  const o = new ExcelJS.Workbook(); await o.xlsx.load(r.bytes as unknown as ExcelJS.Buffer);
  return { r, d: o.getWorksheet('RELATORIO BENEFICIARIOS')!, s: o.getWorksheet('RESUMO')! };
}
describe('relatório do cliente pró-rata', () => {
  it('escolhe a formatação pelo tipo de cobrança', () => {
    expect(modoRelatorioCliente('INCLUSÃO')).toBe('prorata');
    expect(modoRelatorioCliente('INCLUSÃO/EXCLUSÃO')).toBe('prorata');
    expect(modoRelatorioCliente('NÃO-PRORATA')).toBe('nao-prorata');
    expect(modoRelatorioCliente('INCLUSÃO/EXCLUSÃO/COPAR')).toBeNull();
    expect(modoRelatorioCliente('TAXA ADESÃO')).toBe('taxa-adesao');
    expect(modoRelatorioCliente('NÃO-PRORATA/COPAR')).toBeNull();
    expect(modoRelatorioCliente('30 dias')).toBeNull();
  });
  it('mantém inclusão, exclusão e abatimento', async () => {
    const { r, d } = await gerar([l('Mensalidade',100), l('Inclusão',20,'C2'), l('Exclusão',-5,'C3'), l('Abatimento',-3,'C4')]);
    expect(d.rowCount).toBe(5); expect(r.totalRelatorio).toBe(112);
  });
  it('inclusão pós-prazo vira mensalidade', async () => {
    const { d } = await gerar([l('Inclusão Pós-Prazo',50)]);
    expect(d.getRow(2).getCell(5).value).toBe('Mensalidade');
  });
  it('inclusão de valor soma na mensalidade da mesma carteirinha', async () => {
    const { d } = await gerar([l('Mensalidade',80), l('Inclusão de Valor',20)]);
    expect(d.rowCount).toBe(2); expect(d.getRow(2).getCell(6).value).toBe(100);
  });
  it('inclusão de valor sem mensalidade permanece', async () => {
    const { d } = await gerar([l('Mensalidade',80), l('Inclusão de Valor',20,'C9')]);
    expect(d.rowCount).toBe(3);
  });
  it('reajustes somam na mensalidade pela carteirinha', async () => {
    const { d } = await gerar([l('Mensalidade',100), l('Reajuste - Variação de Custo',10), l('Reajuste - Mudança de Faixa-Etária',5)]);
    expect(d.rowCount).toBe(2); expect(d.getRow(2).getCell(6).value).toBe(115);
  });
  it('resumo recalculado com módulo, outros tipos e total geral', async () => {
    const { s } = await gerar([l('Mensalidade',100), l('Mensalidade',100,'C2'), l('Mensalidade',150,'C3'), l('Inclusão',20,'C4')]);
    expect(s.getRow(1).values).toEqual([undefined,'Agrupamento','Grupo','Qtd. Vidas','Valor Mensalidade','Valor Total']);
    expect(s.getRow(2).values).toEqual([undefined,'Por Módulo','Enfermaria',3,100,350]);
    expect(s.getRow(3).values).toEqual([undefined,'Por Tipo de Cobrança','Inclusão',1,'',20]);
    expect(s.getRow(4).values).toEqual([undefined,'Total Geral','',3,'',370]);
    expect(s.getRow(7).getCell(1).value).toBe('Contrato: 673');
  });
  it('módulo sem valor repetido usa a média', async () => {
    const { s } = await gerar([l('Mensalidade',100), l('Mensalidade',150,'C2')]);
    expect(s.getRow(2).getCell(4).value).toBe(125);
  });
  it('nome segue o padrão da não-prorata', async () => {
    const { r } = await gerar([l('Mensalidade',100)]);
    expect(r.nome).toBe('FATURAMENTO DAIDO INDUSTRIA - DEZEMBRO2026.xlsx');
  });
  it('erro de total divergente traz os dois totais', () => {
    const e = new TotalDivergenteErro(10, 9);
    expect(e.totalOriginal).toBe(10); expect(e.totalRelatorio).toBe(9);
  });
});
