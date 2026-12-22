import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { gerarRelatorioCliente } from '../lib/relatorio-cliente';

const headers = ['Família','Beneficiário','Titularidade','Tipo Cobrança','Valor','Módulo','Pagador','Contrato','Competência','Cod Pagador','Rescisão'];

async function entrada(quantidade: number) {
  const wb = new ExcelJS.Workbook();
  const detalhes = wb.addWorksheet('Detalhes');
  detalhes.addRow(headers);
  for (let i = 0; i < quantidade; i++) {
    detalhes.addRow([String(i + 1),`Beneficiário ${i + 1}`,'Titular','Mensalidade',100 + (i % 10),'Enfermaria','EMPRESA TESTE','1550','01/12/2026','1234567890123','']);
  }
  const resumo = wb.addWorksheet('Resumo');
  resumo.addRow(['Agrupamento','Grupo','Qtd. Vidas','Valor Total']);
  resumo.addRow(['Por Módulo','Enfermaria',0,0]);
  return new Uint8Array(await wb.xlsx.writeBuffer());
}

describe('relatório do cliente em contratos grandes', () => {
  it('gera 5.000 linhas com totais e apresentação preservados', async () => {
    const rel = await gerarRelatorioCliente(await entrada(5000));
    expect(rel.quantidadeMensalidade).toBe(5000);
    expect(rel.totalOriginal).toBe(522500);
    expect(rel.totalRelatorio).toBe(522500);

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(rel.bytes as unknown as ExcelJS.Buffer);
    const detalhes = wb.getWorksheet('RELATORIO BENEFICIARIOS')!;
    const resumo = wb.getWorksheet('RESUMO')!;
    expect(detalhes.rowCount).toBe(5001);
    expect(resumo.getRow(3).getCell(3).value).toBe(5000);
    expect(resumo.getRow(3).getCell(5).value).toBe(522500);

    expect(detalhes.properties.defaultRowHeight).toBe(15);
    expect(detalhes.getRow(1).getCell(1).font).toMatchObject({ name: 'Arial', size: 8, bold: true });
    expect(detalhes.getRow(1).getCell(1).fill).toMatchObject({ pattern: 'solid', fgColor: { argb: 'FFBFBFBF' } });
    expect(detalhes.getRow(5001).getCell(1).font).toMatchObject({ name: 'Arial', size: 8 });
    expect(detalhes.getRow(5001).getCell(1).border).toMatchObject({ top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } });
    expect(detalhes.getRow(5001).getCell(5).numFmt).toBe('#,##0.00');
    expect(detalhes.getRow(5001).getCell(6).numFmt).toBe('0');
    expect(detalhes.getRow(5001).getCell(11).numFmt).toBe('@');
    expect(detalhes.getRow(5001).getCell(11).value).toBe('01234567890123');
    expect(resumo.getRow(3).getCell(1).font).toMatchObject({ name: 'Arial', size: 8, bold: true });
  }, 30000);
});
