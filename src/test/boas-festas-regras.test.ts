// @vitest-environment node
import { describe, expect, it } from "vitest";
import { elegivel } from "../../supabase/functions/enviar-boas-festas/regras";

describe("data única do envio de Boas Festas", () => {
  it.each(["Fechada", "Diária"])("%s só pode enviar em 23/12", (tipo) => {
    expect(elegivel(tipo, "2026-12-23", 2026)).toBe(true);
    for (let dia = 1; dia <= 31; dia++) {
      if (dia === 23) continue;
      expect(elegivel(tipo, `2026-12-${String(dia).padStart(2, "0")}`, 2026)).toBe(false);
    }
    expect(elegivel(tipo, "2026-11-23", 2026)).toBe(false);
    expect(elegivel(tipo, "2027-01-23", 2026)).toBe(false);
    expect(elegivel(tipo, "2025-12-23", 2026)).toBe(false);
  });

  it("repete a regra nos próximos anos, sem liberação em outro dia", () => {
    expect(elegivel("Fechada", "2027-12-23", 2027)).toBe(true);
    expect(elegivel("Diária", "2027-12-24", 2027)).toBe(false);
  });
});