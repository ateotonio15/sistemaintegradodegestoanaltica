import { describe, expect, it } from "vitest";
import { validarTextoEditado } from "../../supabase/functions/_shared/texto-editado-seguro";

describe("texto editado no envio do relatório", () => {
  it("aceita texto sem links e links da Samel", () => {
    expect(validarTextoEditado(["Prezados, segue o relatório."], [])).toBeNull();
    expect(validarTextoEditado(["Acesse https://portalempresa.samel.com.br/#/login"], [])).toBeNull();
  });
  it("aceita link de fora que já estava no modelo aprovado", () => {
    expect(validarTextoEditado(["Veja https://exemplo.com/guia."], ["Veja https://exemplo.com/guia"])).toBeNull();
  });
  it("bloqueia link de fora digitado no envio", () => {
    expect(validarTextoEditado(["Pague em https://golpe.example/boleto"], ["Sem link"])).toMatch(/link/);
    expect(validarTextoEditado(["ok", "www.samel.com.br.golpe.io"], [])).toMatch(/link/);
  });
  it("bloqueia HTML", () => {
    expect(validarTextoEditado(["<a href='x'>clique</a>"], [])).toMatch(/HTML/);
  });
});
