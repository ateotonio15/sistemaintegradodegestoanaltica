import type { ProgramacaoAnualItem, SecaoProgramacaoAnual } from "./programacao-anual";
import { MESES_PT } from "./palestras-calendario";

export interface ItemExportacao {
  chave: string;
  mesRotulo: string;
  tema: string;
  subtitulo: string;
  descricao: string;
  cor: string;
  corNome: string;
}

export interface DocumentoExportacao {
  secao: SecaoProgramacaoAnual;
  titulo: string;
  ano: string;
  cabecalho: string;
  introducao: string;
  observacoes: string;
  rodape: string;
  contatos: string;
  corPrincipal: string;
  itens: ItemExportacao[];
}

export const TITULO_SECAO: Record<SecaoProgramacaoAnual, string> = {
  gestantes: "Palestras para Gestantes",
  campanhas: "Campanhas Mensais",
};

/** Monta o documento de UMA seção, em ordem de mês, sem misturar a outra programação. */
export function montarDocumentoExportacao(
  dados: ProgramacaoAnualItem[],
  secao: SecaoProgramacaoAnual,
  ano: number,
): DocumentoExportacao {
  const itens = dados
    .filter((item) => item.secao === secao && item.ano === ano)
    .sort((a, b) => a.mes - b.mes)
    .map((item) => ({
      chave: item.id,
      mesRotulo: MESES_PT[item.mes - 1],
      tema: item.tema,
      subtitulo: item.titulo,
      descricao: item.descricao,
      cor: secao === "campanhas" ? item.cor_hex : "#16a34a",
      corNome: secao === "campanhas" ? item.cor_nome : "",
    }));
  return {
    secao,
    titulo: TITULO_SECAO[secao],
    ano: String(ano),
    cabecalho: "Samel · Saúde nas Empresas",
    introducao: secao === "gestantes"
      ? "Conheça a programação anual de palestras dedicadas às gestantes, com temas mensais para apoiar cada fase da gestação."
      : "Conheça o calendário anual de campanhas de saúde, com um tema e uma cor de conscientização para cada mês.",
    observacoes: "",
    rodape: "Samel · Programa Saúde nas Empresas",
    contatos: "",
    corPrincipal: "#15803d",
    itens,
  };
}

export function moverItem<T>(lista: T[], indice: number, direcao: -1 | 1): T[] {
  const destino = indice + direcao;
  if (destino < 0 || destino >= lista.length) return lista;
  const copia = [...lista];
  [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
  return copia;
}

export function nomeArquivoExportacao(doc: DocumentoExportacao, ext: "docx" | "pdf") {
  const base = `${doc.titulo} ${doc.ano}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_|_$/g, "");
  return `${base || "Programacao"}.${ext}`;
}

export interface LogoExportacao { bytes: Uint8Array; tipo: "png" | "jpg"; largura: number; altura: number }

export async function carregarLogo(src: string | Blob): Promise<LogoExportacao> {
  const blob = typeof src === "string" ? await (await fetch(src)).blob() : src;
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return { bytes, tipo: blob.type.includes("png") ? "png" : "jpg", largura: img.naturalWidth, altura: img.naturalHeight };
  } finally { URL.revokeObjectURL(url); }
}

const hexSemCerquilha = (hex: string) => hex.replace("#", "").toUpperCase();
const linhas = (texto: string) => texto.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

export async function gerarDocx(doc: DocumentoExportacao, logo: LogoExportacao | null): Promise<Blob> {
  const d = await import("docx");
  const cor = hexSemCerquilha(doc.corPrincipal);
  const alturaLogo = 48;
  const logoRun = logo ? new d.ImageRun({
    type: logo.tipo,
    data: logo.bytes,
    transformation: { width: Math.round(alturaLogo * logo.largura / logo.altura), height: alturaLogo },
    altText: { title: "Logotipo", description: "Logotipo institucional", name: "Logo" },
  }) : null;

  const corpo: InstanceType<typeof d.Paragraph>[] = [];
  corpo.push(new d.Paragraph({ alignment: d.AlignmentType.CENTER, spacing: { after: 80 },
    children: [new d.TextRun({ text: doc.titulo, bold: true, size: 40, color: cor })] }));
  corpo.push(new d.Paragraph({ alignment: d.AlignmentType.CENTER, spacing: { after: 240 },
    border: { bottom: { style: d.BorderStyle.SINGLE, size: 8, color: cor, space: 6 } },
    children: [new d.TextRun({ text: doc.ano, bold: true, size: 32, color: "374151" })] }));
  for (const l of linhas(doc.introducao)) {
    corpo.push(new d.Paragraph({ alignment: d.AlignmentType.CENTER, spacing: { after: 160 },
      children: [new d.TextRun({ text: l, size: 22, color: "374151" })] }));
  }
  doc.itens.forEach((item) => {
    const corItem = hexSemCerquilha(item.cor);
    corpo.push(new d.Paragraph({ keepNext: true, keepLines: true, spacing: { before: 240, after: 40 },
      border: { left: { style: d.BorderStyle.SINGLE, size: 24, color: corItem, space: 8 } },
      children: [
        new d.TextRun({ text: item.mesRotulo.toUpperCase(), bold: true, size: 24, color: cor }),
        ...(item.corNome ? [new d.TextRun({ text: `  ·  ${item.corNome}`, size: 20, color: "6B7280" })] : []),
      ] }));
    corpo.push(new d.Paragraph({ keepNext: !!(item.subtitulo || item.descricao), keepLines: true, spacing: { after: 40 },
      indent: { left: 200 }, children: [new d.TextRun({ text: item.tema || "—", bold: true, size: 24, color: "111827" })] }));
    const complementares = [item.subtitulo, ...linhas(item.descricao)].filter(Boolean);
    complementares.forEach((t, i) => corpo.push(new d.Paragraph({ keepNext: i < complementares.length - 1, keepLines: true,
      indent: { left: 200 }, spacing: { after: 40 }, children: [new d.TextRun({ text: t, size: 20, color: "4B5563", italics: i === 0 && !!item.subtitulo })] })));
  });
  if (doc.observacoes.trim()) {
    corpo.push(new d.Paragraph({ spacing: { before: 360, after: 80 }, keepNext: true,
      children: [new d.TextRun({ text: "Observações", bold: true, size: 22, color: cor })] }));
    linhas(doc.observacoes).forEach((l) => corpo.push(new d.Paragraph({ children: [new d.TextRun({ text: l, size: 20, color: "374151" })] })));
  }
  if (doc.contatos.trim()) {
    corpo.push(new d.Paragraph({ spacing: { before: 240, after: 80 }, keepNext: true,
      children: [new d.TextRun({ text: "Contatos", bold: true, size: 22, color: cor })] }));
    linhas(doc.contatos).forEach((l) => corpo.push(new d.Paragraph({ children: [new d.TextRun({ text: l, size: 20, color: "374151" })] })));
  }

  const documento = new d.Document({
    styles: { default: { document: { run: { font: "Arial", size: 22 } } } },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1300, right: 1134, bottom: 1134, left: 1134 } } },
      headers: { default: new d.Header({ children: [new d.Paragraph({
        tabStops: [{ type: d.TabStopType.RIGHT, position: 9638 }],
        children: [...(logoRun ? [logoRun] : []), new d.TextRun({ text: `\t${doc.cabecalho}`, size: 18, color: "6B7280" })],
      })] }) },
      footers: { default: new d.Footer({ children: [new d.Paragraph({ alignment: d.AlignmentType.CENTER,
        children: [new d.TextRun({ text: doc.rodape, size: 16, color: "9CA3AF" })] })] }) },
      children: corpo,
    }],
  });
  return d.Packer.toBlob(documento);
}

function hexParaRgb(hex: string): [number, number, number] {
  const h = hexSemCerquilha(hex).padEnd(6, "0");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export async function gerarPdf(doc: DocumentoExportacao, logo: LogoExportacao | null): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const W = 210, H = 297, M = 18, larguraTexto = W - 2 * M - 6;
  const corP = hexParaRgb(doc.corPrincipal);
  const logoData = logo ? `data:image/${logo.tipo === "png" ? "png" : "jpeg"};base64,${btoa(Array.from(logo.bytes, (b) => String.fromCharCode(b)).join(""))}` : null;

  const cabecalhoRodape = () => {
    pdf.setFillColor(...corP); pdf.rect(0, 0, W, 3, "F");
    if (logoData && logo) {
      const h = 12, w = Math.min(50, h * logo.largura / logo.altura);
      pdf.addImage(logoData, logo.tipo === "png" ? "PNG" : "JPEG", M, 8, w, w * logo.altura / logo.largura);
    }
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(8.5); pdf.setTextColor(107, 114, 128);
    pdf.text(doc.cabecalho, W - M, 15, { align: "right" });
    pdf.setDrawColor(229, 231, 235); pdf.line(M, H - 14, W - M, H - 14);
    pdf.setFontSize(8); pdf.setTextColor(156, 163, 175);
    pdf.text(doc.rodape, W / 2, H - 9, { align: "center" });
  };
  cabecalhoRodape();
  let y = 34;
  const limite = H - 20;
  const novaPagina = () => { pdf.addPage(); cabecalhoRodape(); y = 30; };

  pdf.setFont("helvetica", "bold"); pdf.setFontSize(22); pdf.setTextColor(...corP);
  const tituloLinhas = pdf.splitTextToSize(doc.titulo, W - 2 * M) as string[];
  pdf.text(tituloLinhas, W / 2, y, { align: "center" }); y += tituloLinhas.length * 9;
  pdf.setFontSize(16); pdf.setTextColor(55, 65, 81); pdf.text(doc.ano, W / 2, y, { align: "center" }); y += 4;
  pdf.setDrawColor(...corP); pdf.setLineWidth(0.6); pdf.line(W / 2 - 25, y, W / 2 + 25, y); y += 8;
  if (doc.introducao.trim()) {
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(10.5); pdf.setTextColor(75, 85, 99);
    const l = pdf.splitTextToSize(doc.introducao.trim(), W - 2 * M - 10) as string[];
    pdf.text(l, W / 2, y, { align: "center" }); y += l.length * 5 + 4;
  }

  for (const item of doc.itens) {
    pdf.setFontSize(12); pdf.setFont("helvetica", "bold");
    const temaL = pdf.splitTextToSize(item.tema || "—", larguraTexto) as string[];
    pdf.setFontSize(9.5); pdf.setFont("helvetica", "normal");
    const compl = [item.subtitulo, item.descricao.trim()].filter(Boolean).join("\n");
    const descL = compl ? pdf.splitTextToSize(compl, larguraTexto) as string[] : [];
    const altura = 7 + temaL.length * 5.5 + descL.length * 4.5 + 5;
    if (y + altura > limite) novaPagina();
    const [r, g, b] = hexParaRgb(item.cor);
    pdf.setFillColor(r, g, b); pdf.setDrawColor(209, 213, 219); pdf.setLineWidth(0.2);
    pdf.rect(M, y - 4, 2.5, altura - 3, "FD");
    pdf.setFont("helvetica", "bold"); pdf.setFontSize(10.5); pdf.setTextColor(...corP);
    pdf.text(item.mesRotulo.toUpperCase(), M + 6, y);
    if (item.corNome) {
      const w = pdf.getTextWidth(item.mesRotulo.toUpperCase());
      pdf.setFont("helvetica", "normal"); pdf.setFontSize(9); pdf.setTextColor(107, 114, 128);
      pdf.text(`·  ${item.corNome}`, M + 8 + w, y);
    }
    y += 6;
    pdf.setFont("helvetica", "bold"); pdf.setFontSize(12); pdf.setTextColor(17, 24, 39);
    pdf.text(temaL, M + 6, y); y += temaL.length * 5.5;
    if (descL.length) {
      pdf.setFont("helvetica", "normal"); pdf.setFontSize(9.5); pdf.setTextColor(75, 85, 99);
      pdf.text(descL, M + 6, y - 1); y += descL.length * 4.5;
    }
    y += 5;
  }

  for (const [rotulo, texto] of [["Observações", doc.observacoes], ["Contatos", doc.contatos]] as const) {
    if (!texto.trim()) continue;
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(9.5);
    const l = pdf.splitTextToSize(texto.trim(), W - 2 * M) as string[];
    if (y + 8 + l.length * 4.5 > limite) novaPagina();
    y += 3;
    pdf.setFont("helvetica", "bold"); pdf.setFontSize(10.5); pdf.setTextColor(...corP); pdf.text(rotulo, M, y); y += 5.5;
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(9.5); pdf.setTextColor(55, 65, 81); pdf.text(l, M, y); y += l.length * 4.5 + 3;
  }
  return pdf.output("blob");
}
