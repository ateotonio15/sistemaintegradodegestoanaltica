/**
 * Otimizações de desempenho exclusivas da tela Financeiro.
 * Reversão: mude as constantes para `false` (todos os usuários, requer publicação)
 * ou, só no navegador atual, execute no console:
 *   localStorage.setItem("siga:financeiro-otimizacoes", "off"); location.reload();
 * Para reativar: localStorage.removeItem("siga:financeiro-otimizacoes").
 */
export const FINANCEIRO_PAUSAR_ANIMACOES = true;
export const FINANCEIRO_VIRTUALIZAR_TABELA = true;
/** Abaixo deste número de linhas a tabela é renderizada inteira. */
export const FINANCEIRO_LIMIAR_VIRTUALIZACAO = 60;
export const CHAVE_REVERSAO_FINANCEIRO = "siga:financeiro-otimizacoes";
export const CLASSE_SEM_ANIMACOES = "financeiro-sem-animacoes";

export function otimizacoesFinanceiroDesligadas(): boolean {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(CHAVE_REVERSAO_FINANCEIRO) === "off";
  } catch {
    return false;
  }
}

export function deveVirtualizarFinanceiro(totalLinhas: number): boolean {
  return FINANCEIRO_VIRTUALIZAR_TABELA && !otimizacoesFinanceiroDesligadas() && totalLinhas > FINANCEIRO_LIMIAR_VIRTUALIZACAO;
}

export function devePausarAnimacoesFinanceiro(): boolean {
  return FINANCEIRO_PAUSAR_ANIMACOES && !otimizacoesFinanceiroDesligadas();
}

export type ItemTabelaFinanceiro<T> = { tipo: "linha" | "analise"; row: T; chave: string };

/** Achata linhas + linha de análise expandida, sempre sobre a totalidade dos registros. */
export function montarItensFinanceiro<T extends { id: string; rowKey?: string }>(
  rows: T[],
  expandedRowId: string | null,
): ItemTabelaFinanceiro<T>[] {
  const itens: ItemTabelaFinanceiro<T>[] = [];
  for (const row of rows) {
    const chave = row.rowKey ?? row.id;
    itens.push({ tipo: "linha", row, chave });
    if (expandedRowId === chave) itens.push({ tipo: "analise", row, chave: `${chave}::analise` });
  }
  return itens;
}
