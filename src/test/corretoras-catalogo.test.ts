import { describe, expect, it } from "vitest";
import { CORRETORAS_CATALOGO, CORRETORAS_ROTULOS, rotuloCorretora } from "@/lib/corretoras-catalogo";

describe("catálogo de corretoras", () => {
  it("mostra o código ao lado do nome", () => {
    const lefan = CORRETORAS_CATALOGO.find((c) => c.codigo === 254)!;
    expect(rotuloCorretora(lefan)).toBe("254 - LEFAN CORRETORA DE SEGUROS E SERVICOS FINANCEIROS LTDA");
  });

  it("não repete código nem nome", () => {
    expect(new Set(CORRETORAS_CATALOGO.map((c) => c.codigo)).size).toBe(CORRETORAS_CATALOGO.length);
    expect(new Set(CORRETORAS_ROTULOS).size).toBe(CORRETORAS_ROTULOS.length);
  });
});
