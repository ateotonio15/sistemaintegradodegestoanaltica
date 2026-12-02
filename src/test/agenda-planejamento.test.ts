import { describe, expect, it } from "vitest";
import { itensGradeAgenda } from "@/lib/agenda-planejamento";

describe("planejamento na grade de Plantões", () => {
  const items = [{ id: "confirmado", status: "Confirmado" }, { id: "cancelado", status: "Cancelado" }, { id: "concluido", status: "Concluído" }];
  it("não inclui cancelados no planejamento, preservando confirmados e concluídos", () => {
    expect(itensGradeAgenda(items, true).map(item => item.id)).toEqual(["confirmado", "concluido"]);
  });
  it("mantém os registros originais para consulta e exportação", () => {
    itensGradeAgenda(items, true);
    expect(items.map(item => item.id)).toEqual(["confirmado", "cancelado", "concluido"]);
    expect(itensGradeAgenda(items).map(item => item.id)).toEqual(["confirmado", "cancelado", "concluido"]);
  });
});