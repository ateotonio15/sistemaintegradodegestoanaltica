// Validação LOCAL do CPF na Etapa 5 (Vidas Ativas): cálculo dos dígitos, sem consulta.
// A conferência com o CADSUS fica em cadsus-conferencia.ts.
export type StatusCpf = "nao_analisado" | "invalido" | "valido_local";

export const STATUS_CPF_LABEL: Record<StatusCpf, string> = {
  nao_analisado: "Não analisado",
  invalido: "Inválido",
  valido_local: "Válido localmente",
};

/** Remove pontos, traços, espaços e qualquer outro caractere não numérico. */
export function normalizarCpf(v: string | null | undefined): string {
  return String(v ?? "").replace(/\D/g, "");
}

/** Validação matemática local (tamanho, todos iguais e dígitos verificadores). */
export function cpfValidoLocal(v: string | null | undefined): boolean {
  const c = normalizarCpf(v);
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
  const calc = (n: number) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += parseInt(c[i]) * (n + 1 - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === parseInt(c[9]) && calc(10) === parseInt(c[10]);
}

/** Status inicial: vazio = não analisado; inválido nunca vai para consulta externa. */
export function statusCpfLocal(v: string | null | undefined): StatusCpf {
  if (!normalizarCpf(v)) return "nao_analisado";
  return cpfValidoLocal(v) ? "valido_local" : "invalido";
}

/** Exibe apenas os 2 últimos dígitos: ***.***.***-00 */
export function mascararCpf(v: string | null | undefined): string {
  const d = normalizarCpf(v);
  if (!d) return "—";
  return `***.***.***-${d.slice(-2).padStart(2, "*")}`;
}
