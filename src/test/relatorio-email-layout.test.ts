import { describe, expect, it } from "vitest";
import { separarFechamentoRelatorio, montarLayoutRelatorio, temFechamentoRelatorio } from "../../supabase/functions/_shared/relatorio-email-layout";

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
  it("usa a fonte escolhida no modelo", () => {
    const { html } = montarLayoutRelatorio("Mensagem", null, { fonte: "Times New Roman" });
    expect(html).toContain("font-family:'Times New Roman',Times,serif");
  });
  it("oferece Calibri (Corpo) como fonte", () => {
    expect(montarLayoutRelatorio("Mensagem", null, { fonte: "Calibri" }).html).toContain("font-family:Calibri,'Segoe UI',sans-serif");
  });
  it("coloca a despedida personalizada depois do resumo e antes da assinatura", () => {
    const { html, textoCompleto } = montarLayoutRelatorio("Mensagem", "resumo", { fechamento: "Agradecemos a parceria.\n\nAtenciosamente," });
    expect(html.indexOf("cid:resumo")).toBeLessThan(html.indexOf("Agradecemos a parceria."));
    expect(html.indexOf("Agradecemos a parceria.")).toBeLessThan(html.indexOf("cid:assinatura-samel"));
    expect(textoCompleto).toBe("Mensagem\n\nAgradecemos a parceria.\n\nAtenciosamente,");
  });
  it("permite retirar a despedida sem repor o texto padrão", () => {
    const { html, textoCompleto } = montarLayoutRelatorio("Mensagem", null, { fechamento: "" });
    expect(textoCompleto).toBe("Mensagem");
    expect(html).not.toContain("Permanecerei");
  });
  it("mantém Arial quando um modelo antigo não tem fonte", () => {
    expect(montarLayoutRelatorio("Mensagem", null).html).toContain("font-family:Arial,sans-serif");
  });
  it("distingue uma despedida digitada da despedida padrão", () => {
    expect(temFechamentoRelatorio("Mensagem\n\nAtenciosamente,")).toBe(false);
    expect(temFechamentoRelatorio("Mensagem\n\nCordialmente,\nEquipe")).toBe(true);
  });
});