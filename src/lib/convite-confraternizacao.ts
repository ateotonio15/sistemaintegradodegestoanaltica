export const PERFIS_COM_CONVITE = ['executivo', 'executivo_externo', 'comum'] as const;

/** O elfo do convite só aparece para Executivo, Executivo externo e Cadastro. */
export function perfilVeConvite(role: string | null | undefined) {
  return !!role && (PERFIS_COM_CONVITE as readonly string[]).includes(role);
}

export const CONVITE_ID='confraternizacao-2026-12-07';
export const INTERVALO_ENTRADA_CONVITE_MS = 60 * 60 * 1000;
export function tempoAteEntradaConvite(ultimaEntrada: number | null, agora: number) {
 return ultimaEntrada === null ? 0 : Math.max(0, INTERVALO_ENTRADA_CONVITE_MS - Math.max(0, agora - ultimaEntrada));
}
export function chaveSessaoConvite(userId:string,inicioSessao:string|undefined){return `siga:convite:${CONVITE_ID}:${userId}:${inicioSessao??'sessao'}`;}
export function conviteFechadoNaSessao(storage:Pick<Storage,'getItem'>,key:string){try{return storage.getItem(key)==='fechado';}catch{return false;}}
export function fecharConviteNaSessao(storage:Pick<Storage,'setItem'>,key:string){try{storage.setItem(key,'fechado');}catch{/* Estado local continua funcionando. */}}
