import JSZip from "jszip";

const PPTX_MIME = "application/vnd.openxmlformats-officedocument.presentationml.presentation";
const EMU_POR_POLEGADA = 914_400;

type ElementoSlide = {
  id: number;
  nome: string;
  tipo: "sp" | "graphicFrame" | "pic";
  x: number;
  y: number;
  cx: number;
  cy: number;
  cartao: boolean;
};

type GrupoAnimado = {
  elementos: ElementoSlide[];
  efeito: "fade" | "subir";
};

function numero(xml: string, atributo: string): number {
  return Number(xml.match(new RegExp(`\\b${atributo}="(\\d+)"`))?.[1] ?? 0);
}

function elementosDoSlide(xml: string): ElementoSlide[] {
  const elementos: ElementoSlide[] = [];
  const re = /<p:(sp|graphicFrame|pic)\b[\s\S]*?<\/p:\1>/g;
  for (const match of xml.matchAll(re)) {
    const bloco = match[0];
    const propriedades = bloco.match(/<p:cNvPr\b[^>]*\bid="\d+"[^>]*>/)?.[0]
      ?? bloco.match(/<p:cNvPr\b[^>]*\bid="\d+"[^>]*\/>/)?.[0];
    if (!propriedades) continue;
    const id = numero(propriedades, "id");
    const nome = propriedades.match(/\bname="([^"]*)"/)?.[1] ?? "";
    const transformacao = bloco.match(/<(?:a|p):xfrm\b[^>]*>[\s\S]*?<\/(?:a|p):xfrm>/)?.[0] ?? "";
    const x = numero(transformacao.match(/<a:off\b[^>]*\/>/)?.[0] ?? "", "x");
    const y = numero(transformacao.match(/<a:off\b[^>]*\/>/)?.[0] ?? "", "y");
    const cx = numero(transformacao.match(/<a:ext\b[^>]*\/>/)?.[0] ?? "", "cx");
    const cy = numero(transformacao.match(/<a:ext\b[^>]*\/>/)?.[0] ?? "", "cy");
    const cartao = match[1] === "sp"
      && bloco.includes('prst="roundRect"')
      && cx >= EMU_POR_POLEGADA
      && cy >= EMU_POR_POLEGADA * 0.65;
    elementos.push({ id, nome, tipo: match[1] as ElementoSlide["tipo"], x, y, cx, cy, cartao });
  }
  return elementos;
}

function centroDentro(elemento: ElementoSlide, cartao: ElementoSlide): boolean {
  const tolerancia = EMU_POR_POLEGADA * 0.08;
  const x = elemento.x + elemento.cx / 2;
  const y = elemento.y + elemento.cy / 2;
  return x >= cartao.x - tolerancia && x <= cartao.x + cartao.cx + tolerancia
    && y >= cartao.y - tolerancia && y <= cartao.y + cartao.cy + tolerancia;
}

/** Agrupa os objetos de cada cartão para que entrem juntos, como na tela. */
export function gruposDeAnimacao(xml: string, numeroSlide: number): GrupoAnimado[] {
  const todos = elementosDoSlide(xml);
  const conteudo = numeroSlide === 1
    ? todos
    : todos.filter((e) => e.y >= EMU_POR_POLEGADA * 1.8 && e.y < EMU_POR_POLEGADA * 6.45);
  if (!conteudo.length) return [];

  if (numeroSlide === 1) return [{ elementos: conteudo, efeito: "subir" }];

  const cartoes = conteudo.filter((e) => e.cartao);
  const usados = new Set<number>();
  const grupos: GrupoAnimado[] = cartoes.map((cartao) => {
    const elementos = conteudo.filter((e) => !usados.has(e.id) && centroDentro(e, cartao));
    elementos.forEach((e) => usados.add(e.id));
    return {
      elementos,
      efeito: elementos.some((e) => e.tipo === "graphicFrame") ? "fade" as const : "subir" as const,
    };
  }).filter((g) => g.elementos.length > 0);

  const restantes = conteudo.filter((e) => !usados.has(e.id));
  if (restantes.length) grupos.push({ elementos: restantes, efeito: "fade" });

  return grupos.sort((a, b) => {
    const ay = Math.min(...a.elementos.map((e) => e.y));
    const by = Math.min(...b.elementos.map((e) => e.y));
    if (Math.abs(ay - by) > EMU_POR_POLEGADA * 0.45) return ay - by;
    return Math.min(...a.elementos.map((e) => e.x)) - Math.min(...b.elementos.map((e) => e.x));
  });
}

const EFEITOS = {
  fade: { presetID: 10, presetSubtype: 0, filter: "fade" },
  subir: { presetID: 2, presetSubtype: 4, filter: "slide(fromBottom)" },
} as const;

function comportamentoAnimado(id: number, filtro: string, proximoId: () => number): string {
  const visibilidadeId = proximoId();
  const efeitoId = proximoId();
  return `<p:set><p:cBhvr><p:cTn id="${visibilidadeId}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="${id}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>`
    + `<p:animEffect transition="in" filter="${filtro}"><p:cBhvr><p:cTn id="${efeitoId}" dur="400"/><p:tgtEl><p:spTgt spid="${id}"/></p:tgtEl></p:cBhvr></p:animEffect>`;
}

/** Entradas automáticas, suaves e escalonadas, sem cliques adicionais. */
export function xmlDasAnimacoes(grupos: GrupoAnimado[], intervaloMs = 160): string {
  const validos = grupos.filter((g) => g.elementos.length > 0);
  if (!validos.length) return "";
  let ultimoId = 3;
  const proximoId = () => ++ultimoId;

  const blocos = validos.map((grupo, indice) => {
    const efeito = EFEITOS[grupo.efeito];
    const folhas = grupo.elementos.map((elemento, indiceElemento) => {
      const id = proximoId();
      return `<p:par><p:cTn id="${id}" presetID="${efeito.presetID}" presetClass="entr" presetSubtype="${efeito.presetSubtype}" fill="hold" nodeType="${indiceElemento === 0 ? "afterEffect" : "withEffect"}"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>${comportamentoAnimado(elemento.id, efeito.filter, proximoId)}</p:childTnLst></p:cTn></p:par>`;
    }).join("");
    const id = proximoId();
    return `<p:par><p:cTn id="${id}" fill="hold"><p:stCondLst><p:cond delay="${indice * intervaloMs}"/></p:stCondLst><p:childTnLst>${folhas}</p:childTnLst></p:cTn></p:par>`;
  }).join("");

  const builds = validos.flatMap((g) => g.elementos)
    .map((e) => `<p:bldP spid="${e.id}" grpId="0"/>`).join("");

  return `<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst><p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst><p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>${blocos}</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst><p:bldLst>${builds}</p:bldLst></p:timing>`;
}

export function garantirIdsUnicos(xml: string): string {
  const ids = [...xml.matchAll(/<p:cNvPr\b[^>]*\bid="(\d+)"/g)].map((m) => Number(m[1]));
  let proximoId = Math.max(1, ...ids) + 1;
  const usados = new Set<number>();
  return xml.replace(/<p:cNvPr\b[^>]*\bid="\d+"[^>]*>/g, (tag) => {
    const id = numero(tag, "id");
    if (!usados.has(id)) {
      usados.add(id);
      return tag;
    }
    while (usados.has(proximoId)) proximoId++;
    usados.add(proximoId);
    return tag.replace(/\bid="\d+"/, `id="${proximoId}"`);
  });
}

export function animarXmlDoSlide(xml: string, numeroSlide: number): string {
  const semMovimentoAnterior = garantirIdsUnicos(xml)
    .replace(/<p:transition\b[\s\S]*?<\/p:transition>/g, "")
    .replace(/<p:timing>[\s\S]*?<\/p:timing>/g, "");
  const transicao = '<p:transition spd="fast" advClick="1" p14:dur="350" xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main"><p:push dir="l"/></p:transition>';
  const movimento = transicao + xmlDasAnimacoes(gruposDeAnimacao(semMovimentoAnterior, numeroSlide));
  // Tabelas também possuem p:extLst dentro de p:nvPr; só consideramos uma
  // extensão depois de p:clrMapOvr, que é onde ficam os filhos diretos do slide.
  const inicioCores = semMovimentoAnterior.lastIndexOf("<p:clrMapOvr");
  const fimCores = inicioCores >= 0 ? semMovimentoAnterior.indexOf(">", inicioCores) : -1;
  const inicioRodape = fimCores >= 0 ? fimCores + 1 : 0;
  const extRelativa = semMovimentoAnterior.slice(inicioRodape).indexOf("<p:extLst");
  const posicao = extRelativa >= 0 ? inicioRodape + extRelativa : semMovimentoAnterior.lastIndexOf("</p:sld>");
  if (posicao < 0) throw new Error(`Slide ${numeroSlide} sem fechamento válido.`);
  return semMovimentoAnterior.slice(0, posicao) + movimento + semMovimentoAnterior.slice(posicao);
}

async function corrigirExtensoesDeMidia(zip: JSZip): Promise<void> {
  const substituicoes = new Map<string, string>();
  const midias = Object.keys(zip.files).filter((nome) => /^ppt\/media\/[^/]+\.[^/]+$/.test(nome));
  for (const caminho of midias) {
    const bytes = await zip.file(caminho)!.async("uint8array");
    const extensaoReal = bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF ? "jpeg"
      : bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47 ? "png"
        : null;
    if (!extensaoReal || caminho.toLowerCase().endsWith(`.${extensaoReal}`)) continue;
    const novoCaminho = caminho.replace(/\.[^.]+$/, `.${extensaoReal}`);
    if (zip.file(novoCaminho)) continue;
    zip.file(novoCaminho, bytes);
    zip.remove(caminho);
    substituicoes.set(caminho.split("/").pop()!, novoCaminho.split("/").pop()!);
  }
  if (!substituicoes.size) return;

  const relacoes = Object.keys(zip.files).filter((nome) => nome.endsWith(".rels"));
  for (const caminho of relacoes) {
    let xml = await zip.file(caminho)!.async("string");
    for (const [antigo, novo] of substituicoes) xml = xml.split(antigo).join(novo);
    zip.file(caminho, xml);
  }
}

/** Reempacota o PPTX gerado no navegador acrescentando transições e entradas. */
export async function adicionarMovimentoPptx(arquivo: ArrayBuffer | Uint8Array | Blob): Promise<Blob> {
  const zip = await JSZip.loadAsync(arquivo);
  await corrigirExtensoesDeMidia(zip);
  const slides = Object.keys(zip.files)
    .filter((nome) => /^ppt\/slides\/slide\d+\.xml$/.test(nome) && !zip.files[nome].dir)
    .sort((a, b) => Number(a.match(/slide(\d+)\.xml$/)?.[1]) - Number(b.match(/slide(\d+)\.xml$/)?.[1]));

  if (!slides.length) throw new Error("O PowerPoint não contém slides para animar.");

  // O PptxGenJS 4.0.1 pode declarar mestres inexistentes e ordenar o mestre de
  // anotações depois da lista de slides; ambos são rejeitados pelo PowerPoint.
  const tipos = await zip.file("[Content_Types].xml")!.async("string");
  const tiposLimpos = tipos.replace(/<Override\b[^>]*\bPartName="([^"]+)"[^>]*\/>/g, (tag, partName: string) =>
    zip.file(partName.replace(/^\//, "")) ? tag : "");
  zip.file("[Content_Types].xml", tiposLimpos);

  const apresentacao = await zip.file("ppt/presentation.xml")!.async("string");
  const mestreNotas = apresentacao.match(/<p:notesMasterIdLst>[\s\S]*?<\/p:notesMasterIdLst>/)?.[0];
  if (mestreNotas) {
    const semMestreNotas = apresentacao.replace(mestreNotas, "");
    zip.file("ppt/presentation.xml", semMestreNotas.replace("<p:sldIdLst>", `${mestreNotas}<p:sldIdLst>`));
  }

  for (const caminho of slides) {
    const numeroSlide = Number(caminho.match(/slide(\d+)\.xml$/)?.[1]);
    const xml = await zip.file(caminho)!.async("string");
    zip.file(caminho, animarXmlDoSlide(xml, numeroSlide));
  }

  return zip.generateAsync({ type: "blob", mimeType: PPTX_MIME, compression: "DEFLATE" });
}

export function baixarPptx(blob: Blob, nomeArquivo: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
