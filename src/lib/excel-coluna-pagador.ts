/** Header aliases only: does not change CNPJ values or report output. */
export const COLUNAS_CNPJ_PAGADOR = ['Cod Pagador', 'cd_pagador', 'CNPJ'];

export function ehColunaCnpjPagador(valor: unknown): boolean {
  const chave = String(valor ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[_\s]+/g, '');
  return chave === 'codpagador' || chave === 'cdpagador' || chave === 'cnpj';
}