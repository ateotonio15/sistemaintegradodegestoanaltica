// A mesma janela vale para todos os tipos de contrato, no calendário de Manaus.
export function elegivel(_tipo: string, hoje: string, ano: number): boolean {
  return hoje === `${ano}-12-23`;
}