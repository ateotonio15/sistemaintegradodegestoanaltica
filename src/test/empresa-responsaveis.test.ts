import { describe, expect, it } from "vitest";
import { nomeExecutivaResponsavel, nomeResponsavelContrato, preencherResponsavelNovaEmpresa } from "@/lib/empresa-responsaveis";

const usuarios = [
  { user_id: "jaina-id", display_name: "Jaina Oliveira", username: "jaina" },
  { user_id: "maria-id", display_name: "Maria Moreira", username: "maria" },
];

describe("responsável de uma nova empresa", () => {
  const novo = { responsavel_user_id: null, responsavel_contrato: null, tipo_contrato: "EMPRESARIAL" };
  const contexto = { userId: "maria-id", role: "comum", editingId: null };
  it("preenche com quem está cadastrando quando é usuário interno do Cadastro", () => {
    expect(preencherResponsavelNovaEmpresa(novo, contexto, usuarios)).toEqual({ ...novo, responsavel_user_id: "maria-id", responsavel_contrato: "Maria Moreira" });
  });
  it("não preenche com conta externa ausente da lista interna", () => {
    expect(preencherResponsavelNovaEmpresa(novo, { ...contexto, userId: "empresa-id" }, usuarios)).toBe(novo);
  });
  it("não escolhe pelo administrador", () => {
    expect(preencherResponsavelNovaEmpresa(novo, { ...contexto, role: "admin" }, usuarios)).toBe(novo);
  });
  it("preserva responsável na edição e seleção manual na nova empresa", () => {
    expect(preencherResponsavelNovaEmpresa(novo, { ...contexto, editingId: "contrato-id" }, usuarios)).toBe(novo);
    const escolhido = { ...novo, responsavel_user_id: "jaina-id" };
    expect(preencherResponsavelNovaEmpresa(escolhido, contexto, usuarios)).toBe(escolhido);
  });
  it("preserva a regra especial de Administradoras", () => {
    const administradora = { ...novo, tipo_contrato: "ADMINISTRADORA", responsavel_contrato: "Márcia Cristina" };
    expect(preencherResponsavelNovaEmpresa(administradora, contexto, usuarios)).toBe(administradora);
  });
});

describe("responsável único da tela e exportação", () => {
  it("usa Maria Moreira vinculada mesmo quando o nome antigo do contrato 222 é Rose Deodato", () => {
    expect(nomeResponsavelContrato({ responsavel_user_id: "maria-id", responsavel_contrato: "Rose Deodato" }, usuarios)).toBe("Maria Moreira");
  });
  it("preserva o nome cadastrado quando o vínculo não está disponível", () => {
    expect(nomeResponsavelContrato({ responsavel_user_id: null, responsavel_contrato: "Rose Deodato" }, usuarios)).toBe("Rose Deodato");
  });
});

describe("nomeExecutivaResponsavel", () => {
  it("usa a executiva vinculada, e não o responsável pelo contrato", () => {
    const empresa = {
      codigo_contrato: "2487",
      responsavel_contrato: "Maria Moreira",
      executiva_user_id: "jaina-id",
    };

    expect(nomeExecutivaResponsavel(empresa, usuarios)).toBe("Jaina Oliveira");
  });

  it("deixa vazio quando a empresa não tem executiva vinculada", () => {
    expect(nomeExecutivaResponsavel({ executiva_user_id: null }, usuarios)).toBe("");
  });
});
