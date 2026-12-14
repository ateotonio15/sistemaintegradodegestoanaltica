export const SETOR_FILA_ATENDIMENTO = "cadastro" as const;

/** Toda conversa da Fila de Atendimento pertence ao Cadastro. */
export function setorFilaAtendimento(_setorSugerido?: string | null) {
  return SETOR_FILA_ATENDIMENTO;
}
