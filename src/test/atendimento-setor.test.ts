import { describe, expect, it } from "vitest";
import { setorFilaAtendimento } from "@/lib/atendimento-setor";

describe("direcionamento da Fila de Atendimento", () => {
  it.each(["cadastro", "relacionamento", "financeiro", undefined])(
    "direciona %s somente para o Cadastro",
    (setorSugerido) => {
      expect(setorFilaAtendimento(setorSugerido)).toBe("cadastro");
    },
  );
});
