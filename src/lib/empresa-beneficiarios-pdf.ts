import { ultimaPaginaDoContrato } from "./relatorio-resumo-contrato";

export interface ResumoBeneficiariosPdf {
  modulos: { nome: string; quantidade: number }[];
  impressoEm: string | null;
}

export const chaveBeneficiariosPdf = (contrato: unknown) => ["empresa-beneficiarios-pdf", String(contrato ?? "").trim()];

/** Only the explicit modules section of the last page is accepted. */
export function extrairModulosUltimaPagina(texto: string, contrato: string | number): ResumoBeneficiariosPdf {
  if (!ultimaPaginaDoContrato(texto, contrato)) throw new Error("A última página do PDF não pertence ao contrato selecionado.");
  const secao = texto.split(/m[oó]dulos\s*:/i)[1]?.split(/impresso\s+em\s*:/i)[0];
  const modulos: ResumoBeneficiariosPdf["modulos"] = [];
  for (const linha of (secao ?? "").split(/\r?\n/)) {
    if (!linha.trim()) continue;
    const match = linha.trim().match(/^(.+?)\s+(\d{1,3}(?:\.\d{3})+|\d+)\s*$/);
    if (!match || !/[a-zá-ú]/i.test(match[1])) throw new Error("Não foi possível identificar as quantidades dos módulos na última página do PDF.");
    const quantidade = Number(match[2].replace(/\./g, ""));
    if (!Number.isSafeInteger(quantidade)) throw new Error("Quantidade inválida no resumo do PDF.");
    modulos.push({ nome: match[1].trim(), quantidade });
  }
  if (!modulos.length) throw new Error("O PDF não apresenta quantidades por módulo na última página.");
  const total = texto.match(/(?:^|\n)\s*Total\s*:\s*(\d{1,3}(?:\.\d{3})+|\d+)/i);
  if (total && Number(total[1].replace(/\./g, "")) !== modulos.reduce((s, m) => s + m.quantidade, 0)) {
    throw new Error("As quantidades dos módulos não conferem com o total da última página do PDF.");
  }
  return { modulos, impressoEm: texto.match(/impresso\s+em\s*:\s*(\d{2}\/\d{2}\/\d{4}(?:\s+\d{2}:\d{2}:\d{2})?)/i)?.[1] ?? null };
}

const nomeNormalizado = (nome: string | null | undefined) => (nome ?? "").replace(/^\d+\s*-\s*/, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

/** The configured column defines accommodation; never infer it from a module name. */
export function quantidadesPorAcomodacao(resumo: ResumoBeneficiariosPdf, enfermaria?: string | null, apartamento?: string | null) {
  const enf = nomeNormalizado(enfermaria), apt = nomeNormalizado(apartamento);
  const quantidade = (nome: string) => {
    if (!nome || (enf && enf === apt)) return null;
    const encontrados = resumo.modulos.filter(m => nomeNormalizado(m.nome) === nome);
    return encontrados.length === 1 ? encontrados[0].quantidade : null;
  };
  return { enfermaria: quantidade(enf), apartamento: quantidade(apt) };
}

export function textoPorLinhasPdf(itens: { str: string; transform: number[] }[]): string {
  const linhas: { y: number; itens: { x: number; texto: string }[] }[] = [];
  for (const item of itens) {
    if (!item.str.trim()) continue;
    const y = item.transform[5], x = item.transform[4];
    // The real OPS PDF offsets module names from their counts by 3.62 points.
    // Adjacent summary rows are at least 12 points apart.
    let linha = linhas.find(l => Math.abs(l.y - y) < 5);
    if (!linha) { linha = { y, itens: [] }; linhas.push(linha); }
    linha.itens.push({ x, texto: item.str });
  }
  return linhas.sort((a, b) => b.y - a.y).map(l => l.itens.sort((a, b) => a.x - b.x).map(i => i.texto).join(" ")).join("\n");
}

export async function lerBeneficiariosUltimaPagina(blob: Blob, contrato: string | number): Promise<ResumoBeneficiariosPdf> {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) });
  try {
    const doc = await task.promise;
    const pagina = await doc.getPage(doc.numPages);
    const conteudo = await pagina.getTextContent();
    const texto = textoPorLinhasPdf(conteudo.items.filter(item => "str" in item));
    return extrairModulosUltimaPagina(texto, contrato);
  } finally {
    await task.destroy();
  }
}