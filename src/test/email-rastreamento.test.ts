import { describe, expect, it } from "vitest";
import { montarLinhaRastreio, urlPixelRastreio, urlPixelConfiavel } from "../../supabase/functions/_shared/email-rastreamento";
import { montarLayoutRelatorio } from "../../supabase/functions/_shared/relatorio-email-layout";
import { descreverLeituraEmail, leituraEmailRecente, avisoLeituraEmail, mapearLeiturasPorMovimentacao, type LeituraEmail, type LeituraEmailComMovimento } from "@/lib/email-leitura";

const linha = (dados: Partial<LeituraEmail>): LeituraEmail => ({
  id: "00000000-0000-4000-8000-000000000001",
  criado_em: "2026-12-09T17:00:00Z",
  aberto_em: null,
  aberto_vezes: 0,
  cliques: 0,
  ultimo_evento_em: null,
  suspeito: false,
  destinatarios: "contato@empresa.com.br",
  ...dados,
});

describe("marca invisível de leitura de e-mail", () => {
  it("grava a linha do e-mail com destinatários únicos em minúsculas e sem link quando não há", () => {
    const linhaRastreio = montarLinhaRastreio({
      envioId: "e1",
      movimentacaoId: "m1",
      empresaId: "em1",
      contrato: "2490",
      competencia: "2026-12",
      periodo: "01-05",
      assunto: "Relatório de conferência",
      destinatarios: ["Contato@Empresa.com.br ", "contato@empresa.com.br", "rh@empresa.com.br", ""],
    });
    expect(linhaRastreio.destinatarios).toBe("contato@empresa.com.br, rh@empresa.com.br");
    expect(linhaRastreio).toMatchObject({ envio_id: "e1", movimentacao_id: "m1", empresa_id: "em1", contrato: "2490", competencia: "2026-12", periodo: "01-05" });
    expect(linhaRastreio.link).toBeNull();
  });

  it("monta o endereço da marca a partir do endereço do próprio sistema", () => {
    expect(urlPixelRastreio("https://xyz.supabase.co/", "abc")).toBe("https://xyz.supabase.co/functions/v1/rastrear-email?t=abc");
  });

  it("só aceita marca em endereço https sem caracteres que quebrem o e-mail", () => {
    expect(urlPixelConfiavel("https://x.supabase.co/functions/v1/rastrear-email?t=abc")).toBe("https://x.supabase.co/functions/v1/rastrear-email?t=abc");
    expect(urlPixelConfiavel("http://x.supabase.co/marca")).toBeNull();
    expect(urlPixelConfiavel('https://x.co/a" onload="alert(1)')).toBeNull();
    expect(urlPixelConfiavel("")).toBeNull();
    expect(urlPixelConfiavel(null)).toBeNull();
  });

  it("inclui a marca invisível no e-mail quando ela existe", () => {
    const marca = "https://x.supabase.co/functions/v1/rastrear-email?t=abc";
    const html = montarLayoutRelatorio("Conferir até 05/12/2026.", null, { pixel: marca }).html;
    expect(html).toContain(`src="${marca}"`);
    expect(html).toContain('width="1" height="1"');
    expect(html).toContain("opacity:0");
  });

  it("não inclui marca quando não há ou quando o endereço não é confiável", () => {
    expect(montarLayoutRelatorio("Conferir.", null, {}).html).not.toContain("rastrear-email");
    expect(montarLayoutRelatorio("Conferir.", null, { pixel: "javascript:alert(1)" }).html).not.toContain("rastrear-email");
  });

  it("descreve a leitura com data, hora, aberturas e cliques", () => {
    expect(descreverLeituraEmail(linha({ aberto_em: null }))).toBeNull();
    expect(descreverLeituraEmail(linha({ aberto_em: "2026-12-09T18:00:00Z" }))).toBe("Visto em 09/12/2026 às 14:00");
    expect(descreverLeituraEmail(linha({ aberto_em: "2026-12-09T18:00:00Z", aberto_vezes: 3, cliques: 1 }))).toBe("Visto em 09/12/2026 às 14:00 (3 vezes) · 1 clique");
  });

  it("mostra a linha do e-mail mais recente e nada quando não há linhas", () => {
    expect(leituraEmailRecente([])).toBeNull();
    const maisRecente = leituraEmailRecente([
      linha({ id: "antiga", criado_em: "2026-12-01T12:00:00Z" }),
      linha({ id: "nova", criado_em: "2026-12-09T12:00:00Z" }),
    ]);
    expect(maisRecente?.id).toBe("nova");
  });

  it("avisa do limite da marca e do caso de programa automático", () => {
    expect(avisoLeituraEmail(linha({ aberto_em: null }))).toBeNull();
    expect(avisoLeituraEmail(linha({ aberto_em: "2026-12-09T18:00:00Z" }))).toContain("imagens bloqueadas");
    expect(avisoLeituraEmail(linha({ aberto_em: "2026-12-09T18:00:00Z", suspeito: true }))).toContain("programa automático");
  });

  it("guarda só a linha mais recente de cada movimentação para a lista", () => {
    const comMovimento = (dados: Partial<LeituraEmail> & { movimentacao_id: string }): LeituraEmailComMovimento => ({ ...linha(dados), ...dados });
    const mapa = mapearLeiturasPorMovimentacao([
      comMovimento({ movimentacao_id: "m1", id: "velha", criado_em: "2026-12-01T12:00:00Z" }),
      comMovimento({ movimentacao_id: "m1", id: "nova", criado_em: "2026-12-09T12:00:00Z" }),
      comMovimento({ movimentacao_id: "m2", id: "outra", criado_em: "2026-12-05T12:00:00Z" }),
    ]);
    expect(mapa.get("m1")?.id).toBe("nova");
    expect(mapa.get("m2")?.id).toBe("outra");
    expect(mapa.size).toBe(2);
  });
});
