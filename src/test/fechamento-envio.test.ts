import { describe, expect, it } from "vitest";
import { resolverFechamentoEnvio } from "../../supabase/functions/_shared/relatorio-email-layout";

const MODELO = "Agradecemos a parceria.\n\nAtenciosamente,";
const CORPO = "Prezados!\n\nConferir até 05/12/2026.";

describe("despedida do envio — \"Texto acima da assinatura\"", () => {
  it("usa o texto digitado neste envio, mesmo com despedida no modelo", () => {
    expect(resolverFechamentoEnvio({ fechamentoEditado: "Ficamos à disposição.", fechamentoModelo: MODELO, texto: CORPO })).toBe("Ficamos à disposição.");
  });
  it("texto vazio enviado de propósito remove a despedida", () => {
    expect(resolverFechamentoEnvio({ fechamentoEditado: "", fechamentoModelo: MODELO, texto: CORPO })).toBe("");
  });
  it("sem edição, mantém a despedida do modelo", () => {
    expect(resolverFechamentoEnvio({ fechamentoModelo: MODELO, texto: CORPO })).toBe(MODELO);
  });
  it("modelo antigo sem despedida própria usa a despedida padrão", () => {
    expect(resolverFechamentoEnvio({ fechamentoModelo: null, texto: CORPO })).toBe("Permanecerei à disposição.\n\nCordialmente,");
  });
  it("despedida digitada dentro do corpo editado continua valendo", () => {
    const corpo = "Prezados!\n\nCordialmente,\nEquipe Cadastro";
    expect(resolverFechamentoEnvio({ corpoEditado: corpo, fechamentoModelo: MODELO, texto: corpo })).toBe("Cordialmente,\nEquipe Cadastro");
  });
  it("edição do corpo sem despedida mantém a despedida do modelo", () => {
    const corpo = "Prezados!\n\nConferir até 05/12/2026.";
    expect(resolverFechamentoEnvio({ corpoEditado: corpo, fechamentoModelo: MODELO, texto: corpo })).toBe(MODELO);
  });
  it("texto digitado neste envio tem prioridade sobre a despedida do corpo editado", () => {
    const corpo = "Prezados!\n\nCordialmente,\nEquipe Cadastro";
    expect(resolverFechamentoEnvio({ fechamentoEditado: "Atenciosamente,", corpoEditado: corpo, fechamentoModelo: MODELO, texto: corpo })).toBe("Atenciosamente,");
  });
});
