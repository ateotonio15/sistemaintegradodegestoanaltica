import { expect, it } from "vitest";
import { podeEditarAcessosPortal, podeVerAcessosPortal } from "@/lib/portal-acesso-permissoes";

it("abre a tela para o Executivo", () => {
  expect(podeVerAcessosPortal("executivo")).toBe(true);
});

it("mantém o Executivo somente consultando", () => {
  expect(podeEditarAcessosPortal("executivo")).toBe(false);
});

it("deixa Admin, Cadastro e Administradoras consultar e alterar", () => {
  for (const role of ["admin", "comum", "administradoras"]) {
    expect(podeVerAcessosPortal(role)).toBe(true);
    expect(podeEditarAcessosPortal(role)).toBe(true);
  }
});

it("fecha a tela para os demais perfis", () => {
  for (const role of ["visualizacao", "financeiro", "enfermeira", "executivo_externo", "diretora", "vendas", null, undefined]) {
    expect(podeVerAcessosPortal(role)).toBe(false);
    expect(podeEditarAcessosPortal(role)).toBe(false);
  }
});
