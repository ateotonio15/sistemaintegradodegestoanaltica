import { describe, expect, it } from "vitest";
import {
  podeVerSecaoHome,
  podeVerAtalhoHomeEnfermeira,
  podeVerSecaoHomeEnfermeira,
  ATALHOS_ENFERMEIRA,
  SECOES_ENFERMEIRA,
} from "@/lib/home-secoes";
import { INTELIGENCIA_SECTIONS } from "@/pages/Home";

const secao = (titulo: string) => {
  const encontrada = INTELIGENCIA_SECTIONS.find((s) => s.title === titulo);
  if (!encontrada) throw new Error(`seção "${titulo}" não encontrada`);
  return encontrada;
};

describe("cards da tela inicial", () => {
  it("esconde Uber Corporativo e Produção de Guias para o login izabelle.santos", () => {
    const ctx = { isAdmin: false, role: "executivo", username: "izabelle.santos" };
    expect(podeVerSecaoHome(secao("Uber Corporativo"), ctx)).toBe(false);
    expect(podeVerSecaoHome(secao("Produção de Guias"), ctx)).toBe(false);
  });

  it("mantém os dois cards para outro executivo", () => {
    const ctx = { isAdmin: false, role: "executivo", username: "carla.valenca" };
    expect(podeVerSecaoHome(secao("Uber Corporativo"), ctx)).toBe(true);
    expect(podeVerSecaoHome(secao("Produção de Guias"), ctx)).toBe(true);
  });

  it("admin continua vendo os dois cards", () => {
    const ctx = { isAdmin: true, role: "admin", username: "izabelle.santos" };
    expect(podeVerSecaoHome(secao("Uber Corporativo"), ctx)).toBe(true);
    expect(podeVerSecaoHome(secao("Produção de Guias"), ctx)).toBe(true);
  });

  it("esconde o card de um login negado mesmo sem lista de perfis", () => {
    expect(
      podeVerSecaoHome({ negarUsuarios: ["izabelle.santos"] }, { isAdmin: false, role: "executivo", username: "izabelle.santos" }),
    ).toBe(false);
  });
});

describe("perfil de enfermagem na tela inicial", () => {
  it("mostra só Contratos e Configurações em Funções/Utilitários", () => {
    expect(podeVerAtalhoHomeEnfermeira({ to: "/empresas" }, "enfermeira")).toBe(true);
    expect(podeVerAtalhoHomeEnfermeira({ to: "/configuracoes" }, "enfermeira")).toBe(true);
    expect(podeVerAtalhoHomeEnfermeira({ to: "/reajustes" }, "enfermeira")).toBe(false);
    expect(podeVerAtalhoHomeEnfermeira({ to: "/admin/fila-atendimento" }, "enfermeira")).toBe(false);
    expect(podeVerAtalhoHomeEnfermeira({ to: "/dependentes-uea" }, "enfermeira")).toBe(false);
  });

  it("esconde um grupo inteiro quando nenhum atalho dele é liberado", () => {
    expect(
      podeVerAtalhoHomeEnfermeira({ children: [{ to: "/reajustes" }, { to: "/vidas" }] }, "enfermeira"),
    ).toBe(false);
    expect(
      podeVerAtalhoHomeEnfermeira({ children: [{ to: "/reajustes" }, { to: "/empresas" }] }, "enfermeira"),
    ).toBe(true);
  });

  it("não restringe os outros perfis", () => {
    for (const role of ["executivo", "tec_enfermagem", "comum", "admin", null, undefined]) {
      expect(podeVerAtalhoHomeEnfermeira({ to: "/reajustes" }, role)).toBe(true);
      expect(podeVerSecaoHomeEnfermeira("Demandas", role)).toBe(true);
    }
  });

  it("deixa só Uber Corporativo e Saúde nas Empresas em Inteligência de Relacionamento", () => {
    expect(podeVerSecaoHomeEnfermeira("Uber Corporativo", "enfermeira")).toBe(true);
    expect(podeVerSecaoHomeEnfermeira("Saúde nas Empresas", "enfermeira")).toBe(true);
    for (const titulo of ["Demandas", "Plantões", "Produção de Guias", "Agenda Cirúrgica", "Mailing de Brindes"]) {
      expect(podeVerSecaoHomeEnfermeira(titulo, "enfermeira")).toBe(false);
    }
  });

  it("as seções liberadas existem de verdade na tela inicial", () => {
    const titulos = INTELIGENCIA_SECTIONS.map((s) => s.title);
    for (const titulo of SECOES_ENFERMEIRA) {
      expect(titulos).toContain(titulo);
    }
    expect(ATALHOS_ENFERMEIRA).toEqual(["/empresas", "/configuracoes"]);
  });
});
