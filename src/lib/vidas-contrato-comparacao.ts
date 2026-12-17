import * as XLSX from "xlsx";
import { normalizarCpf } from "@/lib/inclusoes-vigencia";
import { dataIso } from "@/lib/inclusoes-vigencia-conferencia";

export interface VidaRelatorio { chave: string; cpf: string | null; nome: string | null; adesao?: string | null }
export interface ComparacaoVidas { periodo: number; atualizado: number; entradas: VidaRelatorio[]; reativacoes: VidaRelatorio[]; saidas: VidaRelatorio[] }

const norm = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[_.\-/]+/g, " ").replace(/\s+/g, " ").trim();

/** Lê as vidas do relatório de vidas (Excel) do SIGA. Usa o CPF; sem coluna de CPF, usa o nome do beneficiário. */
export function lerVidasRelatorio(buffer: ArrayBuffer): VidaRelatorio[] {
  const wb = XLSX.read(buffer, { type: "array", cellDates: true });
  for (const aba of wb.SheetNames) {
    const linhas = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[aba], { header: 1, blankrows: false, raw: true });
    for (let h = 0; h < Math.min(20, linhas.length); h++) {
      const cab = (linhas[h] ?? []).map(norm);
      const cCpf = cab.findIndex((c) => c === "cpf" || c.startsWith("cpf ") || c === "nr cpf");
      const cNome = cab.findIndex((c) => ["beneficiario", "nome", "nome beneficiario", "nome do beneficiario"].includes(c));
      if (cCpf < 0 && cNome < 0) continue;
      const cAd = cab.findIndex((c) => ["dt adesao", "data adesao", "data de adesao", "adesao", "dt inclusao", "data inclusao", "data de inclusao", "inicio vigencia", "dt inicio vigencia"].includes(c));
      const mapa = new Map<string, VidaRelatorio>();
      for (const l of linhas.slice(h + 1)) {
        const cpf = cCpf >= 0 ? normalizarCpf(String(l?.[cCpf] ?? "")) : null;
        const nome = cNome >= 0 ? String(l?.[cNome] ?? "").trim() || null : null;
        const chave = cpf ?? (nome ? `NOME:${norm(nome)}` : null);
        const adesao = cAd >= 0 ? dataIso(l?.[cAd]) : null;
        if (chave && !mapa.has(chave)) mapa.set(chave, { chave, cpf, nome, adesao });
      }
      return [...mapa.values()];
    }
  }
  return [];
}

/** Compara o relatório do período com o atualizado: quem entrou e quem saiu. */
/** Adesão no mês de referência (AAAA-MM) ou no mês anterior. Sem data de adesão, não dá para afirmar reativação. */
export function adesaoRecente(adesao: string | null | undefined, mesRef: string): boolean {
  if (!adesao) return true;
  const [y, m] = mesRef.slice(0, 7).split("-").map(Number);
  const ant = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
  const mes = adesao.slice(0, 7);
  return mes === mesRef.slice(0, 7) || mes === ant;
}

/** Compara o relatório do período com o atualizado. Novos com adesão antiga (fora do mês e do anterior) são reativações, não inclusões. */
export function compararVidas(periodo: VidaRelatorio[], atualizado: VidaRelatorio[], mesRef?: string): ComparacaoVidas {
  const a = new Set(periodo.map((v) => v.chave));
  const b = new Set(atualizado.map((v) => v.chave));
  const novos = atualizado.filter((v) => !a.has(v.chave));
  return {
    periodo: a.size,
    atualizado: b.size,
    entradas: novos.filter((v) => !mesRef || adesaoRecente(v.adesao, mesRef)),
    reativacoes: mesRef ? novos.filter((v) => !adesaoRecente(v.adesao, mesRef)) : [],
    saidas: periodo.filter((v) => !b.has(v.chave)),
  };
}

export type BaseComparacaoVidas = { tipo: "atualizado" } | { tipo: "mes_seguinte"; mes: string; permiteAtualizado: boolean };

/**
 * Com o que comparar o relatório de um mês (AAAA-MM): o mês corrente usa o relatório atualizado;
 * um mês anterior usa o fechamento do mês seguinte. O relatório atualizado só substitui o mês
 * seguinte quando esse mês é o corrente e ainda não tem fechamento.
 */
export function baseComparacaoVidas(mesRef: string, mesAtual: string): BaseComparacaoVidas {
  if (mesRef >= mesAtual) return { tipo: "atualizado" };
  const [y, m] = mesRef.split("-").map(Number);
  const mes = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  return { tipo: "mes_seguinte", mes, permiteAtualizado: mes >= mesAtual };
}

const MESES_VIDAS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
/** "2026-10" → "Outubro/2026". */
export function formatarMesVidas(mesRef: string): string {
  const [y, m] = mesRef.split("-").map(Number);
  return `${MESES_VIDAS[m - 1] ?? mesRef}/${y}`;
}
