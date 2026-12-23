/** Dados gravados somente depois que o e-mail ao Financeiro foi aceito. */
export function montarAtualizacaoFechamentoSemOk(hojeISO: string, justificativa?: string | null): {
  data_envio_financeiro: string;
  motivo_fechamento_sem_ok: string;
} {
  const motivo = (justificativa ?? "").trim();
  if (motivo.length < 5) throw new Error("Informe o motivo/justificativa do envio direto ao Financeiro.");
  if (motivo.length > 1000) throw new Error("O motivo do fechamento sem OK deve ter no máximo 1000 caracteres.");
  return { data_envio_financeiro: hojeISO, motivo_fechamento_sem_ok: motivo };
}
