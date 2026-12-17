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

export function mesAnterior(mes: string) {
  const [y, m] = mes.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}

/** Same diff used by Administradoras: in the later month only = entry; in the earlier only = exit. Null when either month has no readable report. */
export function compararMeses(anterior: Set<string>, atual: Set<string>) {
  if (anterior.size === 0 || atual.size === 0) return null;
  return {
    totalAnterior: anterior.size,
    totalAtual: atual.size,
    entradas: [...atual].filter(c => !anterior.has(c)).sort(),
    saidas: [...anterior].filter(c => !atual.has(c)).sort(),
  };
}
