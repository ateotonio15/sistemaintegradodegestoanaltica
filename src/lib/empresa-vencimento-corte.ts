const REGRAS: Record<number, { data_corte: number; periodo_movimentacao: string }> = {
  5: { data_corte: 25, periodo_movimentacao: "20-25" },
  10: { data_corte: 30, periodo_movimentacao: "25-30" },
  15: { data_corte: 5, periodo_movimentacao: "01-05" },
  20: { data_corte: 10, periodo_movimentacao: "05-10" },
  25: { data_corte: 15, periodo_movimentacao: "10-15" },
  30: { data_corte: 20, periodo_movimentacao: "15-20" },
};

export const DIAS_VENCIMENTO_TABELA = [5, 10, 15, 20, 25, 30] as const;

/** Only explicit draft changes apply the supplied table; saved rows are untouched. */
export function movimentacaoPorVencimento(
  vencimento: number | "",
  tipoMovimentacao: string | null | undefined,
  tipoContrato: string | null | undefined,
  particularidade = false,
): { data_corte?: number; periodo_movimentacao?: string } {
  if (particularidade || tipoContrato === "ADMINISTRADORA" || vencimento === "") return {};
  const regra = REGRAS[vencimento];
  if (!regra) return {};
  if (tipoMovimentacao === "Diária") return { data_corte: regra.data_corte };
  if (tipoMovimentacao === "Fechada") return { periodo_movimentacao: regra.periodo_movimentacao };
  return {};
}