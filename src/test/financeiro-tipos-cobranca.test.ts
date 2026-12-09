import { describe, expect, it } from "vitest";
import { TIPOS_FINANCEIRO } from "@/lib/financeiro-utils";

describe("tipos de cobrança", () => {
  it("permite NÃO-PRORATA/COPAR como opção distinta de NÃO-PRORATA", () => {
    expect(TIPOS_FINANCEIRO).toContain("NÃO-PRORATA/COPAR");
    expect(TIPOS_FINANCEIRO).toContain("NÃO-PRORATA");
  });
});