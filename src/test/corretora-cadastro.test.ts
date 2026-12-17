import { describe, expect, it } from "vitest";
import { prepararNovaCorretora } from "@/lib/corretora-cadastro";
import { rotuloCorretora } from "@/lib/corretoras-catalogo";

describe("nova corretora", () => {
  it("pede código e nome e monta o formato do SIGA", () => {
    expect(rotuloCorretora(prepararNovaCorretora("500", " NOVA CORRETORA ", []))).toBe("500 - NOVA CORRETORA");
  });
  it("não aceita código vazio ou inválido", () => {
    for (const codigo of ["", "0", "-1", "1.5", "abc", "2147483648"]) expect(() => prepararNovaCorretora(codigo, "Nova", [])).toThrow("código");
  });
  it("não aceita nome vazio", () => {
    expect(() => prepararNovaCorretora("500", " ", [])).toThrow("nome");
  });
  it("não substitui outra corretora com o mesmo código", () => {
    expect(() => prepararNovaCorretora("0223", "Outra", [{ codigo: 223, nome: "IWR (HRS)" }])).toThrow("já pertence a IWR (HRS)");
  });
});