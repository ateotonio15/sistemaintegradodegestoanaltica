import { describe, it, expect } from "vitest";
import ExcelJS from "exceljs";
import { zipSync, unzipSync, strToU8, strFromU8 } from "fflate";
import { compactarXlsx, criarFiltroLinhasVazias } from "@/lib/xlsx-compactar";

const filtrar = (xml: string, tamanhoPedaco: number) => {
  const f = criarFiltroLinhasVazias();
  const bytes = strToU8(xml);
  let out = "";
  for (let i = 0; i < bytes.length; i += tamanhoPedaco) {
    const fim = i + tamanhoPedaco >= bytes.length;
    out += strFromU8(f.processar(bytes.subarray(i, i + tamanhoPedaco), fim));
  }
  return out;
};

const XML =
  '<worksheet><sheetData>' +
  '<row r="1"><c r="A1" t="s"><v>0</v></c></row>' +
  '<row r="2" s="3"><c r="A2" s="3"/><c r="B2" s="3"/></row>' +
  '<row r="3"/>' +
  '<row r="4"><c r="A4"><f>SUM(A1:A3)</f></c></row>' +
  '<row r="5"><c r="A5" t="inlineStr"><is><t>texto</t></is></c></row>' +
  '<row r="6"><c r="A6" s="1"></c></row>' +
  '</sheetData><rowBreaks count="1"><brk id="4"/></rowBreaks></worksheet>';
const ESPERADO =
  '<worksheet><sheetData>' +
  '<row r="1"><c r="A1" t="s"><v>0</v></c></row>' +
  '<row r="4"><c r="A4"><f>SUM(A1:A3)</f></c></row>' +
  '<row r="5"><c r="A5" t="inlineStr"><is><t>texto</t></is></c></row>' +
  '</sheetData><rowBreaks count="1"><brk id="4"/></rowBreaks></worksheet>';

describe("compactação de planilhas com linhas vazias", () => {
  it("remove só as linhas sem valor, fórmula ou texto, em qualquer corte dos pedaços", () => {
    for (const t of [1, 2, 3, 5, 7, 13, 64, 10_000]) expect(filtrar(XML, t)).toBe(ESPERADO);
  });

  it("arquivo pequeno é devolvido sem alteração", async () => {
    const buf = new Uint8Array(500).buffer;
    expect(await compactarXlsx(buf)).toBe(buf);
  });

  it("planilha inchada é lida com os mesmos valores, nas mesmas linhas", async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Retroativo");
    ws.getCell("A1").value = "Nome";
    ws.getCell("B1").value = 310.5;
    ws.getCell("A900").value = "Depois do vazio";
    wb.addWorksheet("RESUMO").getCell("C3").value = 42;
    const original = unzipSync(new Uint8Array(await wb.xlsx.writeBuffer()));
    // Simula a formatação arrastada: 150 mil linhas só com estilo no fim da aba.
    const nome = "xl/worksheets/sheet1.xml";
    const vazias = Array.from({ length: 150_000 }, (_, i) =>
      `<row r="${1000 + i}"><c r="A${1000 + i}" s="1"/><c r="B${1000 + i}" s="1"/></row>`).join("");
    original[nome] = strToU8(strFromU8(original[nome]).replace("</sheetData>", vazias + "</sheetData>"));
    // sem compressão para o arquivo passar do tamanho mínimo
    const inchado = zipSync(original, { level: 0 });
    const compacto = await compactarXlsx(inchado.buffer as ArrayBuffer);
    expect(compacto.byteLength).toBeLessThan(inchado.byteLength / 20);
    const lido = new ExcelJS.Workbook();
    await lido.xlsx.load(compacto);
    const aba = lido.getWorksheet("Retroativo")!;
    expect(aba.getCell("A1").value).toBe("Nome");
    expect(aba.getCell("B1").value).toBe(310.5);
    expect(aba.getCell("A900").value).toBe("Depois do vazio");
    expect(aba.rowCount).toBe(900);
    expect(lido.getWorksheet("RESUMO")!.getCell("C3").value).toBe(42);
  });
});
