import { describe, expect, it } from "vitest";
import { deveExibirAutorFaturamento, type StatusFinanceiro } from "@/lib/financeiro-utils";

describe("autor do faturamento na tabela", () => {
  it.each([
    "Em faturamento",
    "Faturado",
    "Aguardando validação",
    "Nota emitida",
    "Enviada",
  ] as StatusFinanceiro[])("mostra o autor em %s", (status) => {
    expect(deveExibirAutorFaturamento(status)).toBe(true);
  });

  it.each(["Pendente", "Aguardando nota", "Fora do prazo", "Aguardando faturamento"] as StatusFinanceiro[])(
    "não cria autoria em %s",
    (status) => expect(deveExibirAutorFaturamento(status)).toBe(false),
  );
});
