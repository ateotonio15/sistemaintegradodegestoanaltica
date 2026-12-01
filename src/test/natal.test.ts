import { describe, it, expect } from "vitest";
import { periodoNatalino } from "@/lib/natal";
import { diasParaNatal } from "@/components/natal/NatalLogin";
describe("tema natalino", () => {
  it("ativo de 01/12 a 06/01", () => {
    expect(periodoNatalino(new Date(2026, 11, 1))).toBe(true);
    expect(periodoNatalino(new Date(2027, 0, 6))).toBe(true);
    expect(periodoNatalino(new Date(2027, 0, 7))).toBe(false);
    expect(periodoNatalino(new Date(2026, 10, 30))).toBe(false);
  });
  it("contagem até o Natal", () => {
    expect(diasParaNatal(new Date(2026, 11, 1))).toBe(24);
    expect(diasParaNatal(new Date(2026, 11, 25))).toBe(0);
    expect(diasParaNatal(new Date(2026, 11, 26))).toBeNull();
  });
});
import { periodoAnoNovo, anoNovo } from "@/lib/natal";
describe("fase de Ano Novo", () => {
  it("de 26/12 a 06/01", () => {
    expect(periodoAnoNovo(new Date(2026, 11, 25))).toBe(false);
    expect(periodoAnoNovo(new Date(2026, 11, 26))).toBe(true);
    expect(periodoAnoNovo(new Date(2027, 0, 6))).toBe(true);
    expect(periodoAnoNovo(new Date(2027, 0, 7))).toBe(false);
  });
  it("ano que chega", () => {
    expect(anoNovo(new Date(2026, 11, 28))).toBe(2027);
    expect(anoNovo(new Date(2027, 0, 2))).toBe(2027);
  });
});
