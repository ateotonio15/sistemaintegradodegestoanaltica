import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import PptxGenJS from "pptxgenjs";
import { adicionarMovimentoPptx, animarXmlDoSlide, garantirIdsUnicos, gruposDeAnimacao, xmlDasAnimacoes } from "@/modules/saude-empresas/lib/pptx-animacoes";

const EMU = 914400;
const forma = (id: number, x: number, y: number, w: number, h: number, tipo = "rect") => `
  <p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Forma ${id}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
  <p:spPr><a:xfrm><a:off x="${x * EMU}" y="${y * EMU}"/><a:ext cx="${w * EMU}" cy="${h * EMU}"/></a:xfrm><a:prstGeom prst="${tipo}"/></p:spPr></p:sp>`;
const texto = (id: number, x: number, y: number, w: number, h: number) => forma(id, x, y, w, h).replace("</p:spPr>", "</p:spPr><p:txBody><a:p>Texto</a:p></p:txBody>");
const slide = (conteudo: string) => `<p:sld xmlns:p="p" xmlns:a="a"><p:cSld><p:spTree>${conteudo}</p:spTree></p:cSld><p:clrMapOvr/></p:sld>`;

describe("movimento do PowerPoint da campanha", () => {
  it("cada cartão entra inteiro e em sequência, sem animar título e rodapé", () => {
    const xml = slide([
      texto(2, 0.6, 0.9, 8, 0.8),
      forma(3, 0.6, 2.3, 2.8, 3.6, "roundRect"), texto(4, 0.8, 2.7, 2.4, 1), texto(5, 0.8, 4, 2.4, 0.5),
      forma(6, 3.7, 2.3, 2.8, 3.6, "roundRect"), texto(7, 3.9, 2.7, 2.4, 1), texto(8, 3.9, 4, 2.4, 0.5),
      texto(9, 0.6, 7, 6, 0.3),
    ].join(""));
    const grupos = gruposDeAnimacao(xml, 2);
    expect(grupos.map((g) => g.elementos.map((e) => e.id))).toEqual([[3, 4, 5], [6, 7, 8]]);
    const animado = animarXmlDoSlide(xml, 2);
    expect(animado).toContain('<p:push dir="l"/>');
    expect(animado).toContain('delay="160"');
    expect(animado).not.toContain('spid="2"');
    expect(animado).not.toContain('spid="9"');
  });

  it("a capa entra como um único bloco, como na apresentação da tela", () => {
    const xml = slide(texto(2, 0.7, 2.9, 7.6, 1.2) + texto(3, 0.7, 4.15, 7.6, 0.6));
    expect(gruposDeAnimacao(xml, 1)).toHaveLength(1);
    expect(gruposDeAnimacao(xml, 1)[0].elementos.map((e) => e.id)).toEqual([2, 3]);
  });

  it("mantém a ordem exigida pelo PowerPoint: transição, movimento e extensões", () => {
    const xml = slide(forma(2, 0.6, 2, 3, 2, "roundRect")).replace("</p:sld>", "<p:extLst></p:extLst></p:sld>");
    const animado = animarXmlDoSlide(xml, 2);
    expect(animado.indexOf("<p:transition")).toBeLessThan(animado.indexOf("<p:timing>"));
    expect(animado.indexOf("<p:timing>")).toBeLessThan(animado.indexOf("<p:extLst"));
    expect(animado.match(/<p:timing>/g)).toHaveLength(1);
    expect(animado.match(/<p:transition/g)).toHaveLength(1);
  });

  it("não confunde a extensão interna de uma tabela com a extensão do slide", () => {
    const tabela = '<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="8" name="Tabela"/><p:nvPr><p:extLst/></p:nvPr></p:nvGraphicFramePr><p:xfrm><a:off x="548640" y="2148840"/><a:ext cx="1000000" cy="900000"/></p:xfrm></p:graphicFrame>';
    const animado = animarXmlDoSlide(slide(tabela), 7);
    expect(animado.indexOf("</p:clrMapOvr>")).toBeLessThan(animado.indexOf("<p:transition"));
    expect(animado.indexOf("<p:transition")).toBeLessThan(animado.indexOf("<p:timing>"));
    expect(animado.indexOf("<p:timing>")).toBeLessThan(animado.lastIndexOf("</p:sld>"));
    expect(animado).toContain('<p:nvPr><p:extLst/></p:nvPr>');
  });

  it("não cria movimento vazio nem IDs de tempo duplicados", () => {
    expect(xmlDasAnimacoes([])).toBe("");
    const xml = animarXmlDoSlide(slide(forma(2, 0.6, 2, 3, 2, "roundRect") + texto(3, 0.8, 2.4, 2, 1)), 2);
    const ids = [...xml.matchAll(/<p:cTn id="(\d+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("renumera IDs duplicados antes de vincular as animações", () => {
    const xml = slide(forma(8, 0.6, 2, 3, 2, "roundRect") + texto(8, 0.9, 2.5, 2, 1));
    const corrigido = garantirIdsUnicos(xml);
    const ids = [...corrigido.matchAll(/<p:cNvPr\b[^>]*\bid="(\d+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(2);
    const animado = animarXmlDoSlide(xml, 2);
    const alvos = [...animado.matchAll(/<p:spTgt spid="(\d+)"/g)].map((m) => m[1]);
    expect(new Set(alvos)).toEqual(new Set(ids));
  });

  it("corrige a extensão e a referência de uma imagem JPEG nomeada como PNG", async () => {
    const zip = new JSZip();
    zip.file("[Content_Types].xml", '<Types><Override PartName="/ppt/presentation.xml"/></Types>');
    zip.file("ppt/presentation.xml", "<p:presentation/>");
    zip.file("ppt/slides/slide1.xml", slide(forma(2, 0.7, 2.9, 7.6, 1.2)));
    zip.file("ppt/media/fundo.png", Uint8Array.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00]));
    zip.file("ppt/slides/_rels/slide1.xml.rels", '<Relationships><Relationship Target="../media/fundo.png"/></Relationships>');
    const animado = await adicionarMovimentoPptx(await zip.generateAsync({ type: "arraybuffer" }));
    const resultado = await JSZip.loadAsync(animado);
    expect(resultado.file("ppt/media/fundo.png")).toBeNull();
    expect(resultado.file("ppt/media/fundo.jpeg")).not.toBeNull();
    expect(await resultado.file("ppt/slides/_rels/slide1.xml.rels")!.async("string")).toContain("../media/fundo.jpeg");
  });

  it("grava transição e animações em um PPTX real sem remover seus slides", async () => {
    const pptx = new PptxGenJS();
    pptx.layout = "LAYOUT_WIDE";
    const s = pptx.addSlide();
    s.addText("Resultados da campanha", { x: 0.6, y: 0.9, w: 8, h: 0.8 });
    s.addShape(pptx.ShapeType.roundRect, { x: 0.6, y: 2.2, w: 3, h: 3, fill: { color: "FFFFFF" } });
    s.addText("42%", { x: 0.9, y: 2.8, w: 2.4, h: 1 });
    const original = await pptx.write({ outputType: "arraybuffer" }) as ArrayBuffer;
    const animado = await adicionarMovimentoPptx(original);
    const zip = await JSZip.loadAsync(animado);
    const xml = await zip.file("ppt/slides/slide1.xml")!.async("string");
    expect(xml).toContain("<p:transition");
    expect(xml).toContain('filter="slide(fromBottom)"');
    expect(xml).toContain("Resultados da campanha");
    expect(Object.keys(zip.files).some((nome) => nome === "ppt/slides/slide1.xml")).toBe(true);
  });
});
