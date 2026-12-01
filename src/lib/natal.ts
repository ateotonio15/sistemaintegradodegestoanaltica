/** Tema natalino ativo de 1º de dezembro até 6 de janeiro (Dia de Reis). */
export function periodoNatalino(data: Date = new Date()): boolean {
  const m = data.getMonth();
  const d = data.getDate();
  return m === 11 || (m === 0 && d <= 6);
}
export const NATAL_OCULTO_KEY = "siga-natal-oculto";

/** Fase de Ano Novo: 26/12 a 06/01. */
export function periodoAnoNovo(data: Date = new Date()): boolean {
  return (data.getMonth() === 11 && data.getDate() >= 26) || (data.getMonth() === 0 && data.getDate() <= 6);
}
/** Ano que está chegando (ou que acabou de começar). */
export function anoNovo(data: Date = new Date()): number {
  return data.getMonth() === 11 ? data.getFullYear() + 1 : data.getFullYear();
}
export const MENSAGEM_NATAL_PADRAO =
  "Que este Natal traga paz, saúde e alegria para você e sua família. Obrigado por cada dia de dedicação ao longo deste ano. Que o novo ano venha cheio de conquistas para todos nós!";
export const NATAL_DICA_KEY = "siga-natal-dica-vista";
