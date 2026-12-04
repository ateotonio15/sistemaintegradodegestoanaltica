/**
 * Otimizações da aba Arquivos — PROTÓTIPO (somente prévia), restritas ao perfil Financeiro.
 * Duas reversões independentes, por navegador (console):
 *   localStorage.setItem("siga:arquivos-pausa-animacoes", "off")  // volta animações
 *   localStorage.setItem("siga:arquivos-carga-por-empresa", "off") // volta carga completa
 * Reativar: localStorage.removeItem(<chave>). Para todos: mude as constantes para false.
 */
export const ARQUIVOS_PAUSAR_ANIMACOES = true;
export const ARQUIVOS_CARGA_POR_EMPRESA = true;
export const CHAVE_ARQUIVOS_ANIMACOES = "siga:arquivos-pausa-animacoes";
export const CHAVE_ARQUIVOS_CARGA = "siga:arquivos-carga-por-empresa";
export const CLASSE_ARQUIVOS_SEM_ANIMACOES = "arquivos-sem-animacoes";

function desligado(chave: string): boolean {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(chave) === "off";
  } catch {
    return false;
  }
}

export function devePausarAnimacoesArquivos(isFinanceiro: boolean): boolean {
  return isFinanceiro && ARQUIVOS_PAUSAR_ANIMACOES && !desligado(CHAVE_ARQUIVOS_ANIMACOES);
}

export function deveCarregarPorEmpresa(isFinanceiro: boolean): boolean {
  return isFinanceiro && ARQUIVOS_CARGA_POR_EMPRESA && !desligado(CHAVE_ARQUIVOS_CARGA);
}

export type ResumoLinha = { empresa_id: string; categoria: string; total: number };
export type AporteResumo = {
  parcelas: { competencia: string }[];
  arquivo?: { empresa_id: string; categoria: string; competencia: string; status: string } | null;
};

/**
 * Reproduz as contagens da lista completa (arquivos ativos + lançamentos retroativos
 * + parcelas de aporte em outras competências) a partir da consulta resumida.
 */
export function contarResumo(
  resumo: ResumoLinha[],
  lancamentos: { empresa_id: string }[],
  aportes: AporteResumo[],
): Map<string, Map<string, number>> {
  const m = new Map<string, Map<string, number>>();
  const add = (emp: string, cat: string, n: number) => {
    const c = m.get(emp) ?? new Map<string, number>();
    c.set(cat, (c.get(cat) ?? 0) + n);
    m.set(emp, c);
  };
  for (const r of resumo) add(r.empresa_id, r.categoria, Number(r.total));
  for (const l of lancamentos) add(l.empresa_id, "Retroativo", 1);
  for (const ap of aportes) {
    const arq = ap.arquivo;
    if (!arq || arq.status !== "ativo") continue;
    for (const p of ap.parcelas) if (p.competencia !== arq.competencia) add(arq.empresa_id, arq.categoria, 1);
  }
  return m;
}
