/** Tema natalino ativo de 1º de dezembro até 6 de janeiro (Dia de Reis). */
export function periodoNatalino(data: Date = new Date()): boolean {
  const m = data.getMonth();
  const d = data.getDate();
  return m === 11 || (m === 0 && d <= 6);
}
export const NATAL_OCULTO_KEY = "siga-natal-oculto";
