import { periodoAnoNovo } from "./natal";

/** Prévia visual exclusiva do Junior; não altera datas nem configurações compartilhadas. */
export const USUARIO_PREVIA_ANO_NOVO = "f6a3e8f6-7276-4217-b143-e593a195f23f";
export function podeVerPreviaAnoNovo(userId: string | undefined, data = new Date()) {
  return userId === USUARIO_PREVIA_ANO_NOVO && data.getMonth() === 11 && data.getDate() < 26;
}
export function temaAnoNovoParaUsuario(userId: string | undefined, previa: boolean, data = new Date()) {
  return periodoAnoNovo(data) || (previa && podeVerPreviaAnoNovo(userId, data));
}
let previa = false;
const listeners = new Set<() => void>();
export const lerPreviaAnoNovo = () => previa;
export function assinarPreviaAnoNovo(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function definirPreviaAnoNovo(userId: string | undefined, ativa: boolean) {
  if (!podeVerPreviaAnoNovo(userId)) return;
  previa = ativa;
  listeners.forEach(listener => listener());
}
