// Serviço isolado: única ligação do SIGA com o microserviço interno da Samel (DataSUS/CADSUS).
// Endereço fixo, chamado só pelo servidor. Entrada: CPF "000.000.000-00" e nascimento "DD/MM/YYYY".
import { extrairCns } from "./cadsus-conferencia.ts";

const URL_CNS = "https://wbhks.samel.com.br/utils.patient/search-cns";
const TEMPO_LIMITE_MS = 8000;

/** O serviço respondeu, mas recusou o pedido (lista de campos com problema): é falha técnica, não "não localizado". */
const recusouPedido = (j: unknown) => Array.isArray((j as { data?: unknown } | null)?.data);

/**
 * Devolve o CNS (15 dígitos) ou null quando o serviço respondeu sem cartão.
 * Timeout, rede, erro HTTP ou resposta ilegível lançam erro: nunca viram erro cadastral.
 */
export async function buscarCnsPorCpf(nrCpf: string, dtNascimento: string, buscar: typeof fetch = fetch): Promise<string | null> {
  const r = await buscar(URL_CNS, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ nrCpf, dtNascimento }),
    signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
  });
  if (!r.ok) { await r.body?.cancel(); throw new Error("servico_indisponivel"); }
  const j = await r.json();
  if (!j || typeof j !== "object" || recusouPedido(j)) throw new Error("resposta_invalida");
  return extrairCns(j);
}
