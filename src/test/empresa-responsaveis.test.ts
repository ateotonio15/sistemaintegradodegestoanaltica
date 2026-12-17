import { describe, expect, it } from "vitest";
import { nomeExecutivaResponsavel, nomeResponsavelContrato } from "@/lib/empresa-responsaveis";

const usuarios = [
  { user_id: "jaina-id", display_name: "Jaina Oliveira", username: "jaina" },
  { user_id: "maria-id", display_name: "Maria Moreira", username: "maria" },
];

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
