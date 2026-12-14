/** Same consolidation used by Administradoras: valid vigência adds to closing entries. */
export function entradasConsolidadasContrato(entradas: number | null | undefined, vigencia: number) {
  return (entradas ?? 0) + vigencia;
}

export function contarInclusoesVigencia(rows: { empresa_id: string; status: string | null; movimentacoes: { mes_referencia: string } | null }[], mes: string) {
  const counts = new Map<string, number>();
  for (const row of rows) {
    if (row.status !== "divergencia_data_adesao" && row.movimentacoes?.mes_referencia === mes) {
      counts.set(row.empresa_id, (counts.get(row.empresa_id) ?? 0) + 1);
    }
  }
  return counts;
}
