export function statusAgenda(status: string): string {
  return status.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase().replace(/\s+/g, "_");
}

/** Cancelamentos continuam consultáveis no dia, mas não ocupam a grade de Plantões. */
export function itensGradeAgenda<T extends { status: string }>(items: T[], ocultarCancelados = false): T[] {
  return ocultarCancelados ? items.filter(item => !["cancelado", "cancelada"].includes(statusAgenda(item.status))) : items;
}