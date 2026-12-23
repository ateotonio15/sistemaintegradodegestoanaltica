export function rotuloAberturaBoasFestas(abertura: string) {
  switch (abertura) {
    case "registrada": return "Abertura registrada";
    case "suspeita": return "Possível abertura automática";
    case "sem_registro": return "Sem abertura registrada";
    case "sem_rastreamento": return "Enviado sem rastreamento";
    default: return "Aguardando envio";
  }
}
export const situacoesBoasFestas: Record<string, string> = {
  enviado: "Enviado", enviando: "Envio em processamento", sem_email: "Sem e-mail cadastrado", pendente: "Ainda não enviado",
};
export function horarioBoasFestas(valor: string | null) {
  return valor ? new Date(valor).toLocaleString("pt-BR", { timeZone: "America/Manaus", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";
}