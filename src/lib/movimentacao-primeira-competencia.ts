type EmpresaPrimeiraCompetencia = {
  status_empresa?: string | null;
  contrato_suspenso?: boolean | null;
  status_implantacao?: string | null;
  primeira_competencia_financeira?: string | null;
};

/** The first competence remains a lower bound even after activation. */
export function permiteCompetenciaMovimentacao(
  empresa: EmpresaPrimeiraCompetencia | null | undefined,
  competencia: string,
): boolean {
  const primeira = empresa?.primeira_competencia_financeira;
  if (primeira) return competencia >= primeira;
  return empresa?.status_implantacao !== "aguardando_primeiro_fechamento";
}

/** Suspension retains the monthly row; termination removes it from the worklist. */
export function participaMovimentacao(
  empresa: EmpresaPrimeiraCompetencia | null | undefined,
  competencia: string,
): boolean {
  return empresa?.status_empresa !== "Inativa" && permiteCompetenciaMovimentacao(empresa, competencia);
}