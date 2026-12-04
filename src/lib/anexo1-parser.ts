import { supabase } from "@/integrations/supabase/client";
import mammoth from "mammoth";
import {
  mesclarFaixasDoAnexo,
  normalizarFaixasEtarias,
  selecionarPaginasTabela,
  valoresDiretosAusentes,
  type FaixasEtariasImportadas,
} from "./anexo1-faixas";

// Polyfill ReadableStream async iterator (Safari iOS não suporta nativamente,
// e o pdf.js v5 depende de `for await ... of stream`).
if (typeof ReadableStream !== "undefined" &&
    !(ReadableStream.prototype as any)[Symbol.asyncIterator]) {
  (ReadableStream.prototype as any)[Symbol.asyncIterator] = function () {
    const reader = this.getReader();
    return {
      next: () => reader.read(),
      return: (value: any) => { reader.releaseLock(); return { value, done: true }; },
      [Symbol.asyncIterator]() { return this; },
    };
  };
  (ReadableStream.prototype as any).values =
    (ReadableStream.prototype as any)[Symbol.asyncIterator];
}

import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import pdfWorker from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";

(pdfjsLib as any).GlobalWorkerOptions.workerSrc = pdfWorker;

export type Anexo1Data = {
  nome: string | null;
  cnpj: string | null;
  telefone: string | null;
  email: string | null;
  responsavel: string | null;
  vidas: number | null;
  data_implantacao: string | null; // YYYY-MM-DD
  dia_vencimento: number | null;
  valor_enfermaria_reais: number | null;
  valor_apartamento_reais: number | null;
  faixas_etarias: FaixasEtariasImportadas | null;
};

async function extractPdfText(file: File) {
  const buf = await file.arrayBuffer();
  const pdf = await (pdfjsLib as any).getDocument({ data: buf }).promise;
  const paginas: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    paginas.push(content.items.map((it: any) => it.str).join(" "));
  }
  return { pdf, paginas, text: paginas.join("\n") };
}

async function renderizarPaginas(pdf: any, indices: number[]): Promise<string[]> {
  const imagens: string[] = [];
  for (const indice of indices) {
    const page = await pdf.getPage(indice + 1);
    const viewport = page.getViewport({ scale: 1.6 });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Não foi possível preparar a leitura da tabela de adesão.");
    await page.render({ canvasContext: context, viewport, background: "#ffffff" }).promise;
    imagens.push(canvas.toDataURL("image/jpeg", 0.85));
    canvas.width = 0;
    canvas.height = 0;
    page.cleanup();
  }
  return imagens;
}

async function extractDocxText(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer: buf });
  return result.value || "";
}

async function extrairDados(text: string, images: string[] = []) {
  const { data, error } = await supabase.functions.invoke("parse-anexo1", {
    body: { text, images },
  });
  if (error) throw error;
  return (data?.data ?? {}) as Anexo1Data;
}

export async function parseAnexo1(file: File): Promise<Anexo1Data> {
  const name = file.name.toLowerCase();
  const isPdf = name.endsWith(".pdf") || file.type === "application/pdf";
  if (!isPdf && !name.endsWith(".docx") && !file.type.includes("word")) {
    throw new Error("Formato não suportado. Envie PDF ou DOCX.");
  }

  let pdf: any = null;
  try {
    let text = "";
    let paginas: string[] = [];
    if (isPdf) {
      const extraido = await extractPdfText(file);
      pdf = extraido.pdf;
      paginas = extraido.paginas;
      text = extraido.text;
    } else {
      text = await extractDocxText(file);
    }

    if (!text.trim() && !isPdf) throw new Error("Não foi possível extrair texto do arquivo.");

    // PDF digitalizado já começa pela leitura visual. Nos demais, a imagem só é
    // usada quando os dois campos diretos dos planos estão realmente vazios.
    if (!text.trim()) {
      const images = await renderizarPaginas(pdf, selecionarPaginasTabela(paginas));
      const resultado = await extrairDados("Texto não disponível; leia as imagens do Anexo I.", images);
      return { ...resultado, faixas_etarias: normalizarFaixasEtarias(resultado.faixas_etarias) };
    }

    const inicial = await extrairDados(text);
    if (!isPdf || !valoresDiretosAusentes(inicial)) {
      return { ...inicial, faixas_etarias: normalizarFaixasEtarias(inicial.faixas_etarias) };
    }

    const images = await renderizarPaginas(pdf, selecionarPaginasTabela(paginas));
    const complemento = await extrairDados(text, images);
    const resultado = mesclarFaixasDoAnexo(inicial, complemento);
    return { ...resultado, faixas_etarias: normalizarFaixasEtarias(resultado.faixas_etarias) };
  } catch (erro: any) {
    throw new Error(erro?.message || "Não foi possível ler o Anexo I e a tabela de adesão.");
  } finally {
    if (pdf) await pdf.destroy();
  }
}
