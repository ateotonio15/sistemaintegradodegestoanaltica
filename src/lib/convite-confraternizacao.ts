export const CONVITE_ID='confraternizacao-2026-12-07';
export function chaveSessaoConvite(userId:string,inicioSessao:string|undefined){return `siga:convite:${CONVITE_ID}:${userId}:${inicioSessao??'sessao'}`;}
export function conviteFechadoNaSessao(storage:Pick<Storage,'getItem'>,key:string){try{return storage.getItem(key)==='fechado';}catch{return false;}}
export function fecharConviteNaSessao(storage:Pick<Storage,'setItem'>,key:string){try{storage.setItem(key,'fechado');}catch{/* Estado local continua funcionando. */}}
