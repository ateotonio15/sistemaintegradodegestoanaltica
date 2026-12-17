const TIPOS_ANEXO_COBRANCA: Record<string, string> = {
  pdf: "application/pdf",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  xls: "application/vnd.ms-excel",
};

export const ACCEPT_ANEXOS_COBRANCA = ".pdf,.xlsx,.xls,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel";

export function tipoAnexoCobranca(nome: string): string | null {
  const extensao = nome.split(".").pop()?.toLowerCase() ?? "";
  return TIPOS_ANEXO_COBRANCA[extensao] ?? null;
}