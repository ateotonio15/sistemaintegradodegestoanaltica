/** Janela curta na virada da hora local, sem repetir ao navegar. */
export const DURACAO_FOGOS_HORA = 8_000;
export function tempoFogosNaHora(data: Date): number | null {
  const decorrido = data.getMinutes() * 60_000 + data.getSeconds() * 1_000 + data.getMilliseconds();
  return decorrido < DURACAO_FOGOS_HORA ? decorrido : null;
}
export function proximaViradaDaHora(data: Date): number {
  const proxima = new Date(data);
  proxima.setHours(data.getHours() + 1, 0, 0, 0);
  return proxima.getTime() - data.getTime();
}