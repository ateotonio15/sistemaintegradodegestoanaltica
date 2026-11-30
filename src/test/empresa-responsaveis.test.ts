import { describe, expect, it } from "vitest";
import { nomeExecutivaResponsavel } from "@/lib/empresa-responsaveis";

const usuarios = [
  { user_id: "jaina-id", display_name: "Jaina Oliveira", username: "jaina" },
  { user_id: "maria-id", display_name: "Maria Moreira", username: "maria" },
];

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
