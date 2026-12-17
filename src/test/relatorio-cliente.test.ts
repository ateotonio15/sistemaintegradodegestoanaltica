import { describe,it,expect } from 'vitest';
import ExcelJS from 'exceljs';
import { analisarExcelFinanceiroPorCnpj } from '../lib/excel-analysis-utils';
import { execFileSync } from 'node:child_process';
import { gerarRelatorioCliente,ehNaoProRata,ORIGEM_RELATORIO_CLIENTE } from '../lib/relatorio-cliente';
import { selecionarAnexosAnalise, expandirAnexosPorGrupo, anexoAlteraStatus, calcularStatusFinanceiro } from '../lib/financeiro-utils';
const headers=['Família','Beneficiário','Titularidade','Tipo Cobrança','Valor','Módulo','Pagador','Contrato','Competência','cd_pagador','Rescisão'];
const linha=(tipo='Mensalidade',valor=100,nome='Ana',tit='Titular',familia='1')=>[familia,nome,tit,tipo,valor,'Enfermaria','STANFLEX MATERIAIS LTDA','222','01/12/2026','1234567890123',''];
async function input(rows: unknown[][], extras: unknown[][]=[]) {const w=new ExcelJS.Workbook();const d=w.addWorksheet('Detalhes');d.addRow(headers);rows.forEach(r=>d.addRow(r));const s=w.addWorksheet('Resumo');s.addRow(['Agrupamento','Grupo','Qtd. Vidas','Valor Total']);s.addRow(['Por Módulo','Enfermaria',99,999]);s.addRow(['Por Titularidade','Titular',99,999]);s.addRow(['Por Tipo de Cobrança','Mensalidade',99,999]);extras.forEach(r=>s.addRow(r));s.addRow(['Total Geral','',99,999]);return new Uint8Array(await w.xlsx.writeBuffer());}
async function output(rows:unknown[][],extras:unknown[][]=[]) {const r=await gerarRelatorioCliente(await input(rows,extras));const w=new ExcelJS.Workbook();await w.xlsx.load(r.bytes as unknown as ExcelJS.Buffer);return {r,d:w.getWorksheet('RELATORIO BENEFICIARIOS'),s:w.getWorksheet('RESUMO')};}
describe('relatório do cliente',()=>{
 it('inclusão e abatimento se anulam em centavos',async()=>{const {r,d}=await output([linha(),linha('Inclusão',20),linha('Abatimento',-20)]);expect(r.totalOriginal).toBe(100);expect(r.totalRelatorio).toBe(100);expect(d?.rowCount).toBe(2);});
 it('inclusão sem abatimento bloqueia',async()=>{await expect(gerarRelatorioCliente(await input([linha(),linha('Inclusão',20)]))).rejects.toThrow('diferença de R$ 20,00');});
 it('exclusão não anulada bloqueia',async()=>{await expect(gerarRelatorioCliente(await input([linha(),linha('Exclusão',-15)]))).rejects.toThrow('diferença de R$ 15,00');});
 it('inclusão pós-prazo vira mensalidade',async()=>{const {r,d}=await output([linha('Inclusão Pós-Prazo',120)]);expect(d?.getRow(2).getCell(4).value).toBe('Mensalidade');expect(r.quantidadeMensalidade).toBe(1);});
 it('reajuste de faixa é consolidado',async()=>{const {r,d}=await output([linha(),linha('Reajuste - Mudança de faixa-etária',25)]);expect(d?.rowCount).toBe(2);expect(d?.getRow(2).getCell(5).value).toBe(125);expect(r.totalRelatorio).toBe(125);});
 it('reajuste de custo é consolidado',async()=>{const {d}=await output([linha(),linha('Reajuste - Variação de custo',10)]);expect(d?.getRow(2).getCell(5).value).toBe(110);});
 it('reajuste sem mensalidade permanece',async()=>{const {d}=await output([linha('Reajuste - Mudança de faixa-etária',25)]);expect(d?.getRow(2).getCell(4).value).toBe('Reajuste - Mudança de faixa-etária');});
 it('CNPJ de 13 dígitos é texto com zero',async()=>{const {d}=await output([linha()]);expect(d?.getRow(2).getCell(11).value).toBe('01234567890123');});
 it('dependentes recebem titular da mesma família',async()=>{const {d}=await output([linha(),linha('Mensalidade',50,'Bia','Dependente'),linha('Mensalidade',60,'Caio','Titular','2')]);expect(d?.getRow(2).getCell(12).value).toBe('');expect(d?.getRow(3).getCell(12).value).toBe('Ana');expect(d?.getRow(4).getCell(12).value).toBe('');});
 it('não consolida reajuste em outra família',async()=>{const {d}=await output([linha(),linha('Reajuste - Variação de custo',10,'Ana','Titular','2')]);expect(d?.rowCount).toBe(3);expect(d?.getRow(2).getCell(5).value).toBe(100);});
 it('cabeçalhos repetidos não entram no total',async()=>{const {r}=await output([linha(),headers]);expect(r.totalOriginal).toBe(100);});
 it('resumo usa moda e quantidade de mensalidade',async()=>{const {s}=await output([linha(),linha('Mensalidade',100,'Bia'),linha('Mensalidade',150,'Caio')]);expect(s?.getRow(2).values).toEqual([undefined,'Por Módulo','Enfermaria',3,100,350]);});
 it('resumo sem moda usa média',async()=>{const {s}=await output([linha(),linha('Mensalidade',150,'Bia')]);expect(s?.getRow(2).getCell(4).value).toBe(125);});
 it('tipos novos entram antes do total e tipos com Qtd zero saem',async()=>{const {s,r}=await output([linha(),linha('Retroativo',30)],[['Por Tipo de Cobrança','Devolução',10,200]]);expect(s?.getRow(3).values).toEqual([undefined,'Por Tipo de Cobrança','Retroativo',1,'',30]);expect(s?.getRow(4).values).toEqual([undefined,'Total Geral','',1,'',130]);expect(r.totalRelatorio).toBe(130);});
 it('nome usa maior competência e pagador principal',async()=>{const r1=linha();r1[8]='01/11/2026';const {r}=await output([r1,linha()]);expect(r.nome).toBe('FATURAMENTO STANFLEX MATERIAIS - DEZEMBRO2026.xlsx');});
 it('identifica somente o valor NÃO-PRORATA',()=>{expect(ehNaoProRata('NÃO-PRORATA')).toBe(true);expect(ehNaoProRata('INCLUSÃO/EXCLUSÃO')).toBe(false);expect(ehNaoProRata(null)).toBe(false);});
 it('relatório gerado mantém o status mesmo sem o original',()=>{const a={origem:ORIGEM_RELATORIO_CLIENTE,nome_arquivo:'relatorio.xlsx'};expect(anexoAlteraStatus(a)).toBe(true);});
 it('pacote servidor permanece igual à função pura',()=>{expect(()=>execFileSync('node',['scripts/build-relatorio-cliente.mjs','--check'])).not.toThrow();});
 it('relatório gerado é analisado no novo modelo e substitui o original',async()=>{const {r}=await output([linha()]);const b=await analisarExcelFinanceiroPorCnpj(r.bytes.buffer as ArrayBuffer);expect(b.length).toBe(1);expect(selecionarAnexosAnalise([{id:'o'},{id:'d',relatorio_fonte_id:'o'}]).map(x=>x.id)).toEqual(['d']);});
 it('arquivos anteriores da macro continuam analisáveis',async()=>{const {r}=await output([linha()]);const w=new ExcelJS.Workbook();await w.xlsx.load(r.bytes as unknown as ExcelJS.Buffer);w.creator='Macro Excel';const b=await w.xlsx.writeBuffer();await expect(analisarExcelFinanceiroPorCnpj(b as ArrayBuffer)).resolves.toBeDefined();});
 it('relatório continua compartilhado no mesmo grupo e período',()=>{const movs=[{id:'a',empresa_id:'1',mes_referencia:'2026-11',periodo:'25-30'},{id:'b',empresa_id:'2',mes_referencia:'2026-11',periodo:'25-30'},{id:'c',empresa_id:'2',mes_referencia:'2026-12',periodo:'25-30'}];const anexo={financeiro_movimentacao_id:'a',origem:ORIGEM_RELATORIO_CLIENTE};const map=expandirAnexosPorGrupo(movs,[anexo],new Map([['1','g'],['2','g']]));expect(map.get('b')).toEqual([anexo]);expect(map.get('c')).toBeUndefined();expect(anexoAlteraStatus(anexo)).toBe(true);});
 it('não altera os bytes originais',async()=>{const bytes=await input([linha(),linha('Inclusão',10),linha('Abatimento',-10)]);const clone=bytes.slice();await gerarRelatorioCliente(bytes);expect(bytes).toEqual(clone);});
 it('rescisão preenchida é mantida',async()=>{const row=linha();row[10]='01/12/2026';const {d}=await output([row]);expect(d?.getRow(1).getCell(12).value).toBe('Rescisão');expect(d?.getRow(2).getCell(12).value).toBe('01/12/2026');});

});
