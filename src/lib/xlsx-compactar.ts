import { Unzip, UnzipInflate, UnzipPassThrough, Zip, ZipDeflate } from "fflate";

/**
 * Planilhas de faturamento às vezes chegam com a formatação arrastada até a
 * última linha do Excel (1.048.576 linhas vazias por aba). O arquivo fica com
 * dezenas de MB e centenas de MB descompactado, e a leitura passa de segundos
 * para minutos. Aqui removemos, antes da leitura, apenas as linhas que não têm
 * nenhum valor nem fórmula — o conteúdo lido pela análise é idêntico.
 */

/** Abaixo deste tamanho o arquivo nunca está inchado: devolvido como veio. */
export const XLSX_COMPACTAR_MIN_ARQUIVO = 1_000_000;
/** Só abas cujo XML descompactado passa deste tamanho são filtradas. */
export const XLSX_COMPACTAR_MIN_ABA = 5_000_000;

const ABA = /^xl\/worksheets\/[^/]+\.xml$/i;

const LT = 0x3c, GT = 0x3e, BARRA = 0x2f, ESP = 0x20;
const fimDeNome = (c: number) => c === ESP || c === GT || c === BARRA || c === 0x09 || c === 0x0a || c === 0x0d;

/**
 * Filtro incremental sobre os bytes do XML da aba: devolve o mesmo XML sem as
 * linhas (`<row>`) que não têm valor (`<v>`), texto embutido (`<is>`) nem
 * fórmula (`<f>`). Tudo fora de `<row>` passa intacto.
 */
export function criarFiltroLinhasVazias() {
  let resto: Uint8Array | null = null;
  const processar = (pedaco: Uint8Array, fim: boolean): Uint8Array => {
    let buf = pedaco;
    if (resto && resto.length) {
      buf = new Uint8Array(resto.length + pedaco.length);
      buf.set(resto, 0);
      buf.set(pedaco, resto.length);
    }
    resto = null;
    const n = buf.length;
    const out = new Uint8Array(n);
    let o = 0;
    let copiado = 0; // até onde a entrada já foi decidida
    let inicioLinha = -1;
    let temConteudo = false;
    let pendente = n; // primeiro byte ainda não decidido ao fim do pedaço
    let i = buf.indexOf(LT, 0);
    while (i >= 0) {
      if (i + 6 > n) { if (inicioLinha < 0) pendente = i; break; } // tag pode estar cortada
      const c1 = buf[i + 1];
      if (inicioLinha < 0) {
        if (c1 === 0x72 && buf[i + 2] === 0x6f && buf[i + 3] === 0x77 && fimDeNome(buf[i + 4])) {
          const fecha = buf.indexOf(GT, i + 4);
          if (fecha < 0) { pendente = i; break; }
          if (buf[fecha - 1] === BARRA) {
            // <row .../> — linha vazia: descarta
            out.set(buf.subarray(copiado, i), o); o += i - copiado;
            copiado = fecha + 1;
          } else {
            inicioLinha = i;
            temConteudo = false;
          }
          i = buf.indexOf(LT, fecha + 1);
          continue;
        }
      } else if (c1 === BARRA) {
        if (buf[i + 2] === 0x72 && buf[i + 3] === 0x6f && buf[i + 4] === 0x77 && buf[i + 5] === GT) {
          const fimLinha = i + 6;
          out.set(buf.subarray(copiado, inicioLinha), o); o += inicioLinha - copiado;
          if (temConteudo) { out.set(buf.subarray(inicioLinha, fimLinha), o); o += fimLinha - inicioLinha; }
          copiado = fimLinha;
          inicioLinha = -1;
        }
      } else if (!temConteudo) {
        if ((c1 === 0x76 || c1 === 0x66) && fimDeNome(buf[i + 2])) temConteudo = true; // <v> ou <f>
        else if (c1 === 0x69 && buf[i + 2] === 0x73 && fimDeNome(buf[i + 3])) temConteudo = true; // <is>
      }
      i = buf.indexOf(LT, i + 1);
    }
    if (inicioLinha >= 0) pendente = inicioLinha;
    if (fim) pendente = n;
    if (pendente > copiado) { out.set(buf.subarray(copiado, pendente), o); o += pendente - copiado; }
    if (pendente < n) resto = buf.slice(pendente);
    return out.subarray(0, o);
  };
  return { processar };
}

/**
 * Devolve o mesmo .xlsx sem as linhas vazias das abas inchadas. Em qualquer
 * dúvida (arquivo pequeno, não é zip, erro na leitura) devolve o original.
 */
export async function compactarXlsx(buffer: ArrayBuffer): Promise<ArrayBuffer> {
  if (buffer.byteLength < XLSX_COMPACTAR_MIN_ARQUIVO) return buffer;
  try {
    return await new Promise<ArrayBuffer>((resolve, reject) => {
      const partes: Uint8Array[] = [];
      let filtrou = false;
      const zip = new Zip((err, dado, final) => {
        if (err) return reject(err);
        partes.push(dado);
        if (!final) return;
        if (!filtrou) return resolve(buffer);
        let total = 0;
        for (const p of partes) total += p.length;
        const saida = new Uint8Array(total);
        let o = 0;
        for (const p of partes) { saida.set(p, o); o += p.length; }
        resolve(saida.buffer);
      });
      const unzip = new Unzip();
      unzip.register(UnzipInflate);
      unzip.register(UnzipPassThrough);
      unzip.onfile = (arq) => {
        const entrada = new ZipDeflate(arq.name, { level: 1 });
        zip.add(entrada);
        const filtrar = ABA.test(arq.name) && (arq.originalSize ?? 0) >= XLSX_COMPACTAR_MIN_ABA;
        if (!filtrar) {
          arq.ondata = (err, dado, final) => {
            if (err) return reject(err);
            entrada.push(dado, final);
          };
        } else {
          filtrou = true;
          const filtro = criarFiltroLinhasVazias();
          arq.ondata = (err, dado, final) => {
            if (err) return reject(err);
            entrada.push(filtro.processar(dado, final), final);
          };
        }
        arq.start();
      };
      unzip.push(new Uint8Array(buffer), true);
      zip.end();
    });
  } catch (e) {
    console.warn("[xlsx-compactar] leitura sem compactação:", e);
    return buffer;
  }
}
