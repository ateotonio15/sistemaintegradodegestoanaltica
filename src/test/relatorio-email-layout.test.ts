import { describe, expect, it } from "vitest";
import { separarFechamentoRelatorio, montarLayoutRelatorio } from "../../supabase/functions/_shared/relatorio-email-layout";

describe("conteúdo do e-mail de conferência", () => {
  it("preserva a mensagem e separa a despedida existente sem duplicar", () => {
    const texto = "Prezados!\n\nConferir até 05/12/2026.\n\nPermanecerei à disposição.\n\nCordialmente,";
    const partes = separarFechamentoRelatorio(texto);
    expect(partes.mensagem.trimEnd()).toBe("Prezados!\n\nConferir até 05/12/2026.");
    expect(partes.fechamento).toBe("Permanecerei à disposição.\n\nCordialmente,");
    expect(montarLayoutRelatorio(texto, "resumo").textoCompleto).toBe(texto);
  });
  it("mantém a despedida personalizada e seu conteúdo posterior", () => {
    expect(separarFechamentoRelatorio("Mensagem\nCordialmente,\nEquipe Cadastro")).toEqual({ mensagem: "Mensagem", fechamento: "Cordialmente,\nEquipe Cadastro" });
  });
  it("completa somente modelos que ainda não têm despedida", () => {
    expect(montarLayoutRelatorio("Prezados!\nRelatório 2490.", null).textoCompleto).toBe("Prezados!\nRelatório 2490.\n\nPermanecerei à disposição.\n\nCordialmente,");
  });
});