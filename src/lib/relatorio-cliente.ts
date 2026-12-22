import ExcelJS from 'exceljs';
import { COLUNAS_CNPJ_PAGADOR, ehColunaCnpjPagador } from './excel-coluna-pagador';

export const ORIGEM_RELATORIO_CLIENTE = 'Relatório do cliente (gerado)';
export const normalizar = (v: unknown): string => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[_\s]+/g, ' ').trim();
export const ehNaoProRata = (tipo: unknown) => normalizar(tipo) === 'nao-prorata';
export type ModoRelatorioCliente = 'nao-prorata' | 'prorata' | 'taxa-adesao';
/** Which client report layout a contract's billing type uses; null = not supported. */
export const modoRelatorioCliente = (tipo: unknown): ModoRelatorioCliente | null => {
  const t = normalizar(tipo);
  if (t === 'nao-prorata') return 'nao-prorata';
  if (t === 'inclusao' || t === 'inclusao/exclusao') return 'prorata';
  if (t === 'taxa adesao') return 'taxa-adesao';
  return null;
};
export class TotalDivergenteErro extends Error {
  constructor(public totalOriginal: number, public totalRelatorio: number) {
    const f = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    super(`Total do relatório (R$ ${f(totalRelatorio)}) diferente do total original (R$ ${f(totalOriginal)}).`);
    this.name = 'TotalDivergenteErro';
  }
}
export const ehRelatorioCliente = (a: { origem?: string | null }) => normalizar(a.origem) === normalizar(ORIGEM_RELATORIO_CLIENTE);
const texto = (v: unknown): string => {
  if (v && typeof v === 'object') {
    if ('result' in v) return texto(v.result);
    if ('text' in v) return texto(v.text);
    if ('richText' in v) return (v.richText as { text: string }[]).map(x => x.text).join('');
    throw new Error('Célula sem resultado calculado no Excel original.');
  }
  return String(v ?? '').trim();
};
const centavos = (v: unknown): number => {
  const t = texto(v);
  if (!t) return 0;
  const n = typeof v === 'number' ? v : Number(t.replace(/R\$|\s/g, '').replace(/^\((.*)\)$/, '-$1').replace(t.includes(',') ? /\./g : /$^/, '').replace(',', '.'));
  if (!Number.isFinite(n)) throw new Error(`Valor inválido: ${t}`);
  return Math.round(n * 100);
};
function tabela(ws: ExcelJS.Worksheet) {
  const first = ws.getRows(1, ws.rowCount)?.find(r => r.actualCellCount > 0);
  if (!first) throw new Error(`Aba ${ws.name} vazia.`);
  const headers: string[] = [];
  first.eachCell({ includeEmpty: true }, c => headers.push(texto(c.value)));
  const rows: unknown[][] = [];
  for (let i = first.number + 1; i <= ws.rowCount; i++) {
    const row = ws.getRow(i);
    if (!row.actualCellCount) continue;
    const values = headers.map((_, k) => {
      const v = row.getCell(k + 1).value;
      if (v instanceof Date || v === null || typeof v !== 'object') return v;
      return 'result' in v ? v.result : texto(v);
    });
    if (headers.every((h, k) => normalizar(values[k]) === normalizar(h))) continue;
    rows.push(values);
  }
  return { headers, rows };
}
const coluna = (h: string[], nomes: string[], required = true): number => {
  const i = h.findIndex(x => nomes.some(n => normalizar(x) === normalizar(n)));
  if (i < 0 && required) throw new Error(`Coluna obrigatória ausente: ${nomes.join(' / ')}`);
  return i;
};
function frequente<T>(valores: T[]): T | undefined {
  const m = new Map<T, number>(); valores.forEach(v => m.set(v, (m.get(v) ?? 0) + 1));
  return [...m].sort((a,b) => b[1]-a[1])[0]?.[0];
}
function competencia(v: unknown): string {
  if (v instanceof Date) return `${v.getUTCFullYear()}-${String(v.getUTCMonth()+1).padStart(2,'0')}`;
  if (typeof v === 'number') return competencia(new Date(Date.UTC(1899,11,30) + v * 86400000));
  const t = texto(v);
  const iso = t.match(/^(\d{4})-(\d{2})(?:-\d{2})?/);
  const br = t.match(/^(?:\d{2}\/)?(\d{2})\/(\d{4})$/);
  const c = iso ? `${iso[1]}-${iso[2]}` : br ? `${br[2]}-${br[1]}` : '';
  if (!c || Number(c.slice(5)) < 1 || Number(c.slice(5)) > 12) throw new Error(`Competência inválida: ${t}`);
  return c;
}
const FONTE_RELATORIO = { name: 'Arial', size: 8 } as const;
const BORDA_RELATORIO = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } } as const;

// Define os estilos antes das linhas: as células já nascem formatadas, sem um
// segundo percurso custoso por todo o relatório depois que ele está montado.
function prepararFormatacao(ws: ExcelJS.Worksheet, colunas: number, valueCols: number[], qtd: number, textCols: number[] = []) {
  ws.views = [{ showGridLines: false }];
  ws.properties.defaultRowHeight = 15;
  for (let c = 1; c <= colunas; c++) {
    const indice = c - 1;
    const numFmt = textCols.includes(indice) ? '@' : valueCols.includes(indice) ? '#,##0.00' : indice === qtd ? '0' : undefined;
    ws.getColumn(c).style = { font: FONTE_RELATORIO, border: BORDA_RELATORIO, ...(numFmt ? { numFmt } : {}) };
  }
}

function formatar(ws: ExcelJS.Worksheet, textCols: number[] = []) {
  const cabecalho = ws.getRow(1);
  cabecalho.eachCell({ includeEmpty: true }, cell => {
    cell.font = { ...FONTE_RELATORIO, bold: true };
    cell.border = BORDA_RELATORIO;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFBFBFBF' } };
    if (!textCols.includes(Number(cell.col) - 1)) delete cell.style.numFmt;
  });
  ws.columns.forEach(c => {
    // As células já herdaram o estilo. Mantenha fora do relatório somente o
    // formato textual da coluna do CNPJ, como na implementação anterior.
    c.style = textCols.includes(c.number - 1) ? { numFmt: '@' } : {};
    let width = 8;
    c.eachCell({ includeEmpty: false }, cell => { width = Math.max(width, texto(cell.value instanceof Date ? cell.value.toISOString().slice(0,10) : cell.value).length + 2); });
    c.width = width;
  });
}

const MESES = ['JANEIRO','FEVEREIRO','MARÇO','ABRIL','MAIO','JUNHO','JULHO','AGOSTO','SETEMBRO','OUTUBRO','NOVEMBRO','DEZEMBRO'];
const nomeArquivo = (principal: string, mes: string) => `FATURAMENTO ${principal.split(/\s+/).slice(0,2).join(' ')} - ${MESES[Number(mes.slice(5))-1]}${mes.slice(0,4)}.xlsx`.replace(/[<>:"/\\|?*\x00-\x1f]/g,'').trim();

/** Pure transformation: never mutates source bytes or persists data. All reconciliation is in integer cents. */
export async function gerarRelatorioCliente(bytes: Uint8Array, modo: ModoRelatorioCliente = 'nao-prorata'): Promise<{ bytes: Uint8Array; nome: string; totalOriginal: number; totalRelatorio: number; quantidadeMensalidade: number; competencia: string }> {
  const input = new ExcelJS.Workbook(); await input.xlsx.load(bytes as unknown as ExcelJS.Buffer);
  const detalhes = input.worksheets.find(w => normalizar(w.name) === 'detalhes');
  const resumo = input.worksheets.find(w => normalizar(w.name) === 'resumo');
  if (!detalhes || !resumo) throw new Error('O Excel deve conter as abas Detalhes e Resumo.');
  const t = tabela(detalhes), s = tabela(resumo);
  const valor = coluna(t.headers, ['Valor']), tipo = coluna(t.headers, ['Tipo Cobrança', 'Tipo de Cobrança']);
  const familia = coluna(t.headers, ['Família', 'Matrícula']);
  const titularidade = coluna(t.headers, ['Titularidade']);
  const beneficiario = coluna(t.headers, ['Beneficiário', 'Nome Beneficiário', 'Nome do Beneficiário', 'Nome']);
  const modulo = coluna(t.headers, ['Módulo', 'Plano']);
  const pagador = coluna(t.headers, ['Pagador', 'Nome Pagador', 'Nome do Pagador']);
  const contrato = coluna(t.headers, ['Contrato', 'Contr', 'cd_contrato', 'Código Contrato']);
  const comp = coluna(t.headers, ['Competência']);
  const cnpj = t.headers.findIndex(ehColunaCnpjPagador);
  if (cnpj < 0) throw new Error(`Coluna obrigatória ausente: ${COLUNAS_CNPJ_PAGADOR.join(' / ')}`);
  const cpf = coluna(t.headers, ['CPF', 'cd_beneficiario', 'Código Beneficiário'], false);
  const cart = coluna(t.headers, ['Carteirinha'], false);
  const juntarRetroativas = (lista: unknown[][]) => {
    const ehRetroativa = (r: unknown[]) => normalizar(texto(r[tipo])) === 'cobranca retroativa';
    const retroativas = lista.filter(ehRetroativa);
    const quantidadeOriginal = retroativas.length;
    if (!quantidadeOriginal || (quantidadeOriginal === 1 && cart >= 0 && texto(retroativas[0][cart]))) return { linhas: lista, quantidadeOriginal };
    const grupos = new Map<string, unknown[][]>();
    retroativas.forEach(r => {
      const k = normalizar(texto(r[pagador]));
      grupos.set(k, [...(grupos.get(k) ?? []), r]);
    });
    const consolidadas = [...grupos.values()].map(grupo => {
      const r: unknown[] = Array(t.headers.length).fill('');
      r[tipo] = 'Cobrança Retroativa';
      r[valor] = grupo.reduce((sum, x) => sum + Number(x[valor]), 0);
      const compFrequente = frequente(grupo.map(x => texto(x[comp])));
      r[comp] = grupo.find(x => texto(x[comp]) === compFrequente)?.[comp] ?? '';
      r[pagador] = frequente(grupo.map(x => texto(x[pagador])).filter(Boolean)) ?? '';
      r[modulo] = frequente(grupo.map(x => texto(x[modulo])).filter(Boolean)) ?? '';
      return r;
    });
    return { linhas: [...lista.filter(r => !ehRetroativa(r)), ...consolidadas], quantidadeOriginal };
  };
  let titular = coluna(t.headers, ['Titular'], false);
  if (titular < 0) { titular = t.headers.length; t.headers.push('Titular'); t.rows.forEach(r => r.push('')); }
  const tit = new Map<string,string>();
  t.rows.forEach(r => { if (normalizar(texto(r[titularidade])) === 'titular') tit.set(texto(r[familia]), texto(r[beneficiario])); });
  const original = t.rows.reduce((sum,r) => sum + centavos(r[valor]), 0);
  let rows = t.rows.map(r => {
    const a = [...r]; a[valor] = centavos(a[valor]);
    a[titular] = normalizar(texto(a[titularidade])) === 'titular' ? '' : tit.get(texto(a[familia])) ?? '';
    if (modo !== 'taxa-adesao' && normalizar(texto(a[tipo])) === 'inclusao pos-prazo') a[tipo] = 'Mensalidade';
    const digits = texto(a[cnpj]).replace(/\D/g,''); a[cnpj] = digits.length === 13 ? `0${digits}` : texto(a[cnpj]);
    return a;
  }).filter(r => modo !== 'nao-prorata' || !['inclusao','abatimento','exclusao'].includes(normalizar(texto(r[tipo]))));
  if (modo !== 'nao-prorata') return proRata(modo === 'taxa-adesao');
  // Family + beneficiary identity + payer + contract prevent cross-person or cross-contract consolidation.
  const identidade = (r: unknown[]) => JSON.stringify([texto(r[familia]), normalizar(texto(r[beneficiario])), cpf >= 0 ? texto(r[cpf]) : '', texto(r[cnpj]), texto(r[contrato])]);
  const mensal = new Map<string, unknown[]>();
  rows.forEach(r => { if (normalizar(texto(r[tipo])) === 'mensalidade' && !mensal.has(identidade(r))) mensal.set(identidade(r),r); });
  rows = rows.filter(r => {
    if (!['reajuste - variacao de custo','reajuste - mudanca de faixa-etaria'].includes(normalizar(texto(r[tipo])))) return true;
    const m = mensal.get(identidade(r)); if (!m) return true;
    m[valor] = Number(m[valor]) + Number(r[valor]); return false;
  });
  const retroativas = juntarRetroativas(rows);
  rows = retroativas.linhas;
  const principal = frequente(rows.map(r => texto(r[pagador])).filter(Boolean));
  const numeroContrato = frequente(rows.filter(r => texto(r[pagador]) === principal).map(r => texto(r[contrato])).filter(Boolean));
  const mes = rows.map(r => competencia(r[comp])).sort().at(-1);
  const total = rows.reduce((sum,r) => sum + Number(r[valor]),0);
  if (original !== total) throw new Error(`Inclusão, abatimento ou exclusão não se anulam: diferença de R$ ${(Math.abs(original-total)/100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}`);
  if (!principal || !numeroContrato || !mes) throw new Error('Pagador, contrato ou competência não encontrados.');
  const wb = new ExcelJS.Workbook();
  wb.creator = 'SIGA - Relatório do cliente (gerado)';
  const out = wb.addWorksheet('RELATORIO BENEFICIARIOS');
  const rescisao = coluna(t.headers, ['Rescisão','Dt_rescisão','Dt rescisão'], false);
  const removeRescisao = rescisao >= 0 && t.rows.every(r => !texto(r[rescisao]));
  const oldQtd = coluna(t.headers, ['QTD'],false);
  const indices = t.headers.map((_,i)=>i).filter(i => !(removeRescisao && i === rescisao) && i !== oldQtd);
  const headers = indices.map(i => t.headers[i]); const vi = indices.indexOf(valor); headers.splice(vi+1,0,'QTD');
  const cnpjSaida = indices.indexOf(cnpj) + (indices.indexOf(cnpj) > vi ? 1 : 0);
  prepararFormatacao(out, headers.length, [vi], vi + 1, [cnpjSaida]);
  out.addRow(headers);
  rows.forEach(r => { const a = indices.map(i => i === valor ? Number(r[i])/100 : r[i]); a.splice(vi+1,0,1); out.addRow(a as ExcelJS.CellValue[]); });
  formatar(out, [cnpjSaida]);
  const rh = [...s.headers]; const agrup = coluna(rh,['Agrupamento']), grupo = coluna(rh,['Grupo']);
  let qi = coluna(rh,['Qtd. Vidas','QTD']), vt = coluna(rh,['Valor Total','Valor']);
  let vm = coluna(rh,['Valor Mensalidade'],false);
  if (vm < 0) { vm = vt; rh.splice(vm,0,'Valor Mensalidade'); if(qi>=vm) qi++; vt++; }
  const base = s.rows.map(r => { const a = [...r]; if(s.headers.length < rh.length) a.splice(vm,0,''); return a; });
  const sr: unknown[][] = [];
  const mens = rows.filter(r => normalizar(texto(r[tipo])) === 'mensalidade');
  const presentes = new Set<string>();
  const calcular = (r: unknown[], kind: string, g: string) => {
    const found = kind === 'por modulo' ? mens.filter(x => normalizar(texto(x[modulo])) === g) : rows.filter(x => normalizar(texto(x[tipo])) === g);
    r[qi] = kind === 'por tipo de cobranca' && g === 'cobranca retroativa' ? retroativas.quantidadeOriginal : found.length;
    r[vt] = found.reduce((sum,x)=>sum+Number(x[valor]),0)/100; r[vm] = '';
    if(kind==='por modulo' && found.length) {
      const vals = found.map(x=>Number(x[valor])); const mode = frequente(vals);
      r[vm] = mode !== undefined && vals.filter(x=>x===mode).length>1 ? mode/100 : Number(r[vt])/found.length;
    }
  };
  for(const r of base) {
    const kind = normalizar(texto(r[agrup])), g = normalizar(texto(r[grupo]));
    if(kind === 'por titularidade' || kind === 'total geral' || g === 'total geral') continue;
    if(kind === 'por tipo de cobranca' && ['mensalidade','inclusao','abatimento','exclusao'].includes(g)) continue;
    if(kind === 'por modulo' || kind === 'por tipo de cobranca') {
      calcular(r,kind,g); if(kind === 'por tipo de cobranca') { presentes.add(g); if(Number(r[qi])===0) continue; }
    }
    sr.push(r);
  }
  const tipos = new Map(rows.map(r => [normalizar(texto(r[tipo])),texto(r[tipo])]));
  tipos.forEach((label,key) => { if(['mensalidade','inclusao','abatimento','exclusao'].includes(key) || presentes.has(key)) return; const r: unknown[] = Array(rh.length).fill(''); r[agrup]='Por Tipo de Cobrança'; r[grupo]=label; calcular(r,'por tipo de cobranca',key); if(Number(r[qi])>0) sr.push(r); });
  const geral: unknown[] = Array(rh.length).fill(''); geral[agrup]='Total Geral'; geral[qi]=mens.length; geral[vt]=total/100;
  const rs = wb.addWorksheet('RESUMO');
  prepararFormatacao(rs, rh.length, [vt, vm], qi);
  rs.addRow(rh); sr.forEach(r=>rs.addRow(r as ExcelJS.CellValue[])); rs.addRow(geral as ExcelJS.CellValue[]).font={...FONTE_RELATORIO,bold:true};
  formatar(rs);
  const footer = rs.getRow(rs.rowCount+3); footer.getCell(1).value=`Contrato: ${numeroContrato}`; footer.font={name:'Arial',size:8,bold:true}; footer.height=15;
  const nome = nomeArquivo(principal, mes);
  return { bytes:new Uint8Array(await wb.xlsx.writeBuffer()), nome,totalOriginal:original/100,totalRelatorio:total/100,quantidadeMensalidade:mens.length,competencia:mes };

  async function proRata(taxa: boolean) {
    if (cart < 0) throw new Error('Coluna obrigatória ausente: Carteirinha');
    const ehTipo = (r: unknown[], ...k: string[]) => k.includes(normalizar(texto(r[tipo])));
    const mensal = new Map<string, unknown[]>();
    rows.forEach(r => { const k = texto(r[cart]); if (k && ehTipo(r,'mensalidade') && !mensal.has(k)) mensal.set(k, r); });
    if (taxa) {
      // TAXA ADESÃO: an "Inclusão de Valor" equal to the carteirinha's post-deadline inclusion is that month's Mensalidade.
      const posPrazo = new Map<string, unknown[][]>();
      rows.forEach(r => { const k = texto(r[cart]); if (k && ehTipo(r,'inclusao pos-prazo')) posPrazo.set(k, [...(posPrazo.get(k) ?? []), r]); });
      rows.forEach(r => {
        const k = texto(r[cart]);
        if (!k || !ehTipo(r,'inclusao de valor') || mensal.has(k)) return;
        if ((posPrazo.get(k) ?? []).some(p => Math.abs(Number(p[valor]) - Number(r[valor])) < 1)) { r[tipo] = 'Mensalidade'; mensal.set(k, r); }
      });
    }
    // Per-beneficiary value differences and reajustes are folded into that carteirinha's Mensalidade.
    let linhas = rows.filter(r => {
      if (!ehTipo(r,'inclusao de valor','reajuste - variacao de custo','reajuste - mudanca de faixa-etaria')) return true;
      const m = mensal.get(texto(r[cart])); if (!m) return true;
      m[valor] = Number(m[valor]) + Number(r[valor]); return false;
    });
    if (taxa) linhas.forEach(r => { if (ehTipo(r,'inclusao','inclusao pos-prazo')) r[tipo] = 'Taxa de Adesão'; });
    if (taxa) {
      // The client sees the adesão net of its Bonificação (same carteirinha); unmatched bonuses stay.
      const adesao = new Map<string, unknown[]>();
      linhas.forEach(r => { const k = texto(r[cart]); if (k && ehTipo(r,'taxa de adesao') && !adesao.has(k)) adesao.set(k, r); });
      linhas = linhas.filter(r => {
        if (!ehTipo(r,'bonificacao')) return true;
        const a = adesao.get(texto(r[cart])); if (!a) return true;
        a[valor] = Math.round(Number(a[valor]) + Number(r[valor])); return false;
      });
    }
    const retroativas = juntarRetroativas(linhas);
    linhas = retroativas.linhas;
    const principal = frequente(linhas.map(r => texto(r[pagador])).filter(Boolean));
    const numeroContrato = frequente(linhas.filter(r => texto(r[pagador]) === principal).map(r => texto(r[contrato])).filter(Boolean));
    const mes = linhas.map(r => competencia(r[comp])).sort().at(-1);
    const total = linhas.reduce((sum,r) => sum + Number(r[valor]),0);
    if (Math.abs(original - total) >= 1) throw new TotalDivergenteErro(original/100, total/100);
    if (!principal || !numeroContrato || !mes) throw new Error('Pagador, contrato ou competência não encontrados.');
    const wb = new ExcelJS.Workbook();
    wb.creator = 'SIGA - Relatório do cliente (gerado)';
    const out = wb.addWorksheet('RELATORIO BENEFICIARIOS');
    const rescisao = coluna(t.headers, ['Rescisão','Dt_rescisão','Dt rescisão'], false);
    const removeRescisao = rescisao >= 0 && t.rows.every(r => !texto(r[rescisao]));
    const oldQtd = coluna(t.headers, ['QTD'],false);
    const indices = t.headers.map((_,i)=>i).filter(i => !(removeRescisao && i === rescisao) && i !== oldQtd);
    const headers = indices.map(i => t.headers[i]); const vi = indices.indexOf(valor); headers.splice(vi+1,0,'QTD');
    const cnpjSaida = indices.indexOf(cnpj) + (indices.indexOf(cnpj) > vi ? 1 : 0);
    prepararFormatacao(out, headers.length, [vi], vi + 1, [cnpjSaida]);
    out.addRow(headers);
    linhas.forEach(r => { const a = indices.map(i => i === valor ? Number(r[i])/100 : r[i]); a.splice(vi+1,0,1); out.addRow(a as ExcelJS.CellValue[]); });
    formatar(out, [cnpjSaida]);
    const mens = linhas.filter(r => ehTipo(r,'mensalidade'));
    const rs = wb.addWorksheet('RESUMO');
    prepararFormatacao(rs, 5, [3, 4], 2);
    rs.addRow(['Agrupamento','Grupo','Qtd. Vidas','Valor Mensalidade','Valor Total']);
    const modulos = new Map<string,string>(); mens.forEach(r => { const k = normalizar(texto(r[modulo])); if(!modulos.has(k)) modulos.set(k, texto(r[modulo])); });
    modulos.forEach((label,k) => {
      const f = mens.filter(r => normalizar(texto(r[modulo])) === k); const vals = f.map(r => Number(r[valor]));
      const soma = vals.reduce((a,b)=>a+b,0); const mode = frequente(vals);
      const unit = mode !== undefined && vals.filter(x=>x===mode).length>1 ? mode/100 : soma/100/f.length;
      rs.addRow(['Por Módulo',label,f.length,unit,soma/100]);
    });
    const tipos = new Map<string,string>();
    if (taxa) ['Taxa de Adesão','Bonificação'].forEach(l => { if (linhas.some(r => normalizar(texto(r[tipo])) === normalizar(l))) tipos.set(normalizar(l), l); });
    linhas.forEach(r => { const k = normalizar(texto(r[tipo])); if(k!=='mensalidade' && !tipos.has(k)) tipos.set(k, texto(r[tipo])); });
    tipos.forEach((label,k) => { const f = linhas.filter(r => normalizar(texto(r[tipo])) === k); rs.addRow(['Por Tipo de Cobrança',label,k === 'cobranca retroativa' ? retroativas.quantidadeOriginal : f.length,'',f.reduce((a,r)=>a+Number(r[valor]),0)/100]); });
    rs.addRow(['Total Geral','',mens.length,'',total/100]).font={...FONTE_RELATORIO,bold:true};
    formatar(rs);
    const footer = rs.getRow(rs.rowCount+3); footer.getCell(1).value=`Contrato: ${numeroContrato}`; footer.font={name:'Arial',size:8,bold:true}; footer.height=15;
    return { bytes:new Uint8Array(await wb.xlsx.writeBuffer()), nome:nomeArquivo(principal,mes),totalOriginal:original/100,totalRelatorio:total/100,quantidadeMensalidade:mens.length,competencia:mes };
  }
}
