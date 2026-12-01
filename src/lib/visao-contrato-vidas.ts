// Cálculos de exibição do painel "Visão do Contrato de Vidas" (somente leitura).
import { diasSuspenso, nivelSuspensao, type NivelSuspensao } from "@/lib/contrato-suspenso";

export function percentual(parte: number, total: number): number | null {
  if (!total || total <= 0) return null;
  return Math.round((parte / total) * 1000) / 10;
}

export function formatarPercentual(p: number | null): string {
  return p == null ? "—" : `${p.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
}

export interface StatusContrato {
  rotulo: string;
  tipo: "ativo" | "suspenso" | "inativo";
  dias: number | null;
  nivel: NivelSuspensao;
}

export function statusContrato(e: {
  contrato_suspenso?: boolean | null;
  data_suspensao?: string | null;
  status_empresa?: string | null;
  data_rescisao?: string | null;
}, hoje: Date = new Date()): StatusContrato {
  if (e.contrato_suspenso) {
    const dias = diasSuspenso(e.data_suspensao, hoje);
    return { rotulo: "Contrato suspenso", tipo: "suspenso", dias, nivel: nivelSuspensao(dias) };
  }
  const s = (e.status_empresa || "").toLowerCase();
  if (s.includes("inativ") || e.data_rescisao) return { rotulo: "Inativo", tipo: "inativo", dias: null, nivel: "normal" };
  return { rotulo: "Ativo", tipo: "ativo", dias: null, nivel: "normal" };
}

/** Agrupa beneficiários por faixa etária informada; sem faixa → "Não informado" por último. */
export function distribuicaoFaixas(rows: { FAIXA_ETARIA?: string | null }[]): { faixa: string; qtd: number }[] {
  const m = new Map<string, number>();
  rows.forEach((r) => {
    const f = (r.FAIXA_ETARIA || "").toString().trim() || "Não informado";
    m.set(f, (m.get(f) || 0) + 1);
  });
  const idadeIni = (f: string) => { const n = /\d+/.exec(f); return n ? Number(n[0]) : 999; };
  return [...m.entries()].map(([faixa, qtd]) => ({ faixa, qtd }))
    .sort((a, b) => (a.faixa === "Não informado" ? 1 : b.faixa === "Não informado" ? -1 : idadeIni(a.faixa) - idadeIni(b.faixa)));
}
