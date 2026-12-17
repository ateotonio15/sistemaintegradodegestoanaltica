import { statusCpfLocal } from "@/lib/cpf-status";
import { excecaoCadsus } from "@/lib/cadsus-conferencia";
import type { BeneficiarioLido, ValidacaoResultado } from "@/lib/relatorio-vidas-validator";

export type FiltroParticipantes = "todos" | "titulares" | "dependentes" | "pendencias";

/** Consulta indisponível é falha técnica: nunca conta como pendência do beneficiário. */
export function temPendenciaParticipante(b: BeneficiarioLido, validacao: ValidacaoResultado) {
  return validacao.pendencias.some((p) => p.linha === b.linha)
    || statusCpfLocal(b.cpf) === "invalido"
    || excecaoCadsus(b.cadsus);
}

export function filtrarParticipante(b: BeneficiarioLido, filtro: FiltroParticipantes, validacao: ValidacaoResultado) {
  if (filtro === "titulares") return b.tipo === "TITULAR";
  if (filtro === "dependentes") return b.tipo !== "TITULAR";
  if (filtro === "pendencias") return temPendenciaParticipante(b, validacao);
  return true;
}
