// A mesma janela vale para todos os tipos de contrato, no calendário de Manaus.
export function elegivel(_tipo: string, hoje: string, ano: number): boolean {
  return hoje === `${ano}-12-23`;
}

// O status financeiro não limita a consulta dos contratos de dezembro.
export function selecionarCompetenciaBoasFestas<T>(
  consulta: { eq: (coluna: string, valor: string) => T },
  ano: number,
): T {
  return consulta.eq("mes_referencia", `${ano}-12`);
}