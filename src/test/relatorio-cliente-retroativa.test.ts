import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { gerarRelatorioCliente, type ModoRelatorioCliente } from '../lib/relatorio-cliente';

const headers = ['Protocolo','Seq. Segurado','Beneficiário','cd_pagador','Carteirinha','Parentesco','Titular','Família','CPF','Data Nasc.','Idade','Faixa Etária','Contrato','Mat. Funcional','Adesão','Titularidade','Tipo Cobrança','Valor','Módulo','Pagador','Competência'];
const linha = (tipo: string, valor: number, extra: Record<string, unknown> = {}) => {
  const dados: Record<string, unknown> = {
    'Beneficiário':'Ana','cd_pagador':'1234567890123','Família':'F1','Contrato':'2529','Titularidade':'Titular',
    'Tipo Cobrança':tipo,'Valor':valor,'Módulo':'Master','Pagador':'GERBERA COSMETICOS LTDA','Competência':'01/11/2026',...extra,
  };
  return headers.map(h => dados[h] ?? '');
};
async function gerar(rows: unknown[][], modo: ModoRelatorioCliente) {
  const w = new ExcelJS.Workbook(); const d = w.addWorksheet('Detalhes'); d.addRow(headers); rows.forEach(r => d.addRow(r));
  const s = w.addWorksheet('Resumo'); s.addRow(['Agrupamento','Grupo','Qtd. Vidas','Valor Total']);
  s.addRow(['Por Módulo','Master',0,0]); s.addRow(['Por Tipo de Cobrança','Mensalidade',0,0]); s.addRow(['Por Tipo de Cobrança','Cobrança Retroativa',0,0]);
  const r = await gerarRelatorioCliente(new Uint8Array(await w.xlsx.writeBuffer()), modo);
  const o = new ExcelJS.Workbook(); await o.xlsx.load(r.bytes as unknown as ExcelJS.Buffer);
  const detalhe = o.getWorksheet('RELATORIO BENEFICIARIOS')!; const resumo = o.getWorksheet('RESUMO')!;
  const registros = (ws: ExcelJS.Worksheet) => {
    const hs = ws.getRow(1).values as unknown[];
    return Array.from({length:ws.rowCount-1},(_,i) => Object.fromEntries(Array.from({length:ws.columnCount},(_,j) => [String(hs[j+1] ?? ''),ws.getRow(i+2).getCell(j+1).value ?? ''])));
  };
  return { r, d:detalhe, s:resumo, linhas:registros(detalhe), resumoLinhas:registros(resumo) };
}

describe('relatório do cliente — cobrança retroativa consolidada', () => {
  it.each(['nao-prorata','prorata','taxa-adesao'] as const)('%s: junta no fim, limpa identificadores e preserva a quantidade original no resumo', async modo => {
    const { r, linhas, resumoLinhas } = await gerar([
      linha('Mensalidade',250),
      linha('Cobrança Retroativa',13.64,{'Carteirinha':'R1','Beneficiário':'Bia','Protocolo':'P1'}),
      linha('Cobrança Retroativa',13.65,{'Carteirinha':'R2','Beneficiário':'Caio','Módulo':'Master'}),
    ],modo);
    expect(linhas).toHaveLength(2);
    const retroativa = linhas.at(-1)!;
    expect(retroativa['Tipo Cobrança']).toBe('Cobrança Retroativa'); expect(retroativa['Valor']).toBe(27.29); expect(retroativa['QTD']).toBe(1);
    expect(retroativa['Competência']).toBe('01/11/2026'); expect(retroativa['Pagador']).toBe('GERBERA COSMETICOS LTDA'); expect(retroativa['Módulo']).toBe('Master');
    const permitidos = new Set(['Tipo Cobrança','Valor','QTD','Competência','Pagador','Módulo']);
    Object.entries(retroativa).filter(([k]) => k && !permitidos.has(k)).forEach(([k,v]) => expect(v, k).toBe(''));
    const resumo = resumoLinhas.find(x => x['Grupo'] === 'Cobrança Retroativa')!;
    expect(resumo['Qtd. Vidas']).toBe(2); expect(resumo['Valor Total']).toBe(27.29); expect(resumo['Valor Mensalidade']).toBe('');
    expect(r.totalOriginal).toBe(277.29); expect(r.totalRelatorio).toBe(277.29);
  });

  it('cria uma linha por pagador e mantém a contagem total original no resumo', async () => {
    const { linhas, resumoLinhas } = await gerar([
      linha('Mensalidade',250),linha('Cobrança Retroativa',10),linha('Cobrança Retroativa',20,{'Pagador':'OUTRO PAGADOR'}),
    ],'nao-prorata');
    expect(linhas.slice(1).map(x => [x['Pagador'],x['Valor'],x['QTD']])).toEqual([['GERBERA COSMETICOS LTDA',10,1],['OUTRO PAGADOR',20,1]]);
    expect(resumoLinhas.find(x => x['Grupo'] === 'Cobrança Retroativa')).toMatchObject({'Qtd. Vidas':2,'Valor Total':30});
  });

  it('mantém uma única retroativa lançada com carteirinha', async () => {
    const { linhas } = await gerar([
      linha('Mensalidade',250),linha('Cobrança Retroativa',30,{'Carteirinha':'RET-1','Beneficiário':'Retroativo Unitário','Protocolo':'P-1'}),
    ],'prorata');
    expect(linhas[1]).toMatchObject({'Carteirinha':'RET-1','Beneficiário':'Retroativo Unitário','Protocolo':'P-1','Valor':30,'QTD':1});
  });

  it('usa o módulo mais frequente das linhas juntadas', async () => {
    const { linhas } = await gerar([
      linha('Mensalidade',250),
      linha('Cobrança Retroativa',10,{'Módulo':'Master'}),
      linha('Cobrança Retroativa',20,{'Módulo':'Apartamento'}),
      linha('Cobrança Retroativa',30,{'Módulo':'Master'}),
    ],'nao-prorata');
    expect(linhas.at(-1)).toMatchObject({'Módulo':'Master','Valor':60,'QTD':1});
  });

  it('reproduz os totais GERBERA: 325 mensalidades e uma retroativa de R$ 4.433,27', async () => {
    const mensalidades = Array.from({length:325},(_,i) => linha(i < 10 ? 'Inclusão Pós-Prazo' : 'Mensalidade',250,{'Carteirinha':`C${i}`}));
    const retroativas = Array.from({length:325},(_,i) => linha('Cobrança Retroativa',i < 27 ? 13.65 : 13.64,{'Carteirinha':`R${i}`}));
    const { r, linhas, resumoLinhas } = await gerar([...mensalidades,...retroativas],'nao-prorata');
    expect(linhas).toHaveLength(326); expect(linhas.filter(x => x['Tipo Cobrança'] === 'Mensalidade')).toHaveLength(325);
    expect(linhas.at(-1)).toMatchObject({'Tipo Cobrança':'Cobrança Retroativa','Valor':4433.27,'QTD':1});
    expect(resumoLinhas.find(x => x['Agrupamento'] === 'Por Módulo')).toMatchObject({'Qtd. Vidas':325,'Valor Mensalidade':250,'Valor Total':81250});
    expect(resumoLinhas.find(x => x['Grupo'] === 'Cobrança Retroativa')).toMatchObject({'Qtd. Vidas':325,'Valor Total':4433.27});
    expect(r.totalRelatorio).toBe(85683.27); expect(r.quantidadeMensalidade).toBe(325);
  });
});
