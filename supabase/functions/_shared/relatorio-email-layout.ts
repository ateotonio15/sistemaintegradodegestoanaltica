import { corpoParaHtml, corpoParaTexto } from "./email-modelo-render.ts";

/** Separa somente a despedida final, sem alterar o conteúdo do modelo escolhido. */
export function separarFechamentoRelatorio(texto: string) {
  const linhas = texto.split("\n");
  const inicio = linhas.findIndex(l => /^\s*(?:\*\*)?(?:Permanecerei à disposição\.|Cordialmente,?)(?:\*\*)?\s*$/i.test(l));
  if (inicio < 0) return { mensagem: texto, fechamento: "Permanecerei à disposição.\n\nCordialmente," };
  return { mensagem: linhas.slice(0, inicio).join("\n"), fechamento: linhas.slice(inicio).join("\n") };
}

/** Tabelas de apresentação mantêm os blocos separados inclusive no Outlook. */
export function montarLayoutRelatorio(texto: string, cidResumo: string | null) {
  const { mensagem, fechamento } = separarFechamentoRelatorio(texto);
  const resumo = cidResumo
    ? `<tr><td style="padding:8px 0 20px"><img src="cid:${cidResumo}" width="700" alt="Resumo do relatório" style="display:block;width:700px;max-width:100%;height:auto;border:0"></td></tr>`
    : "";
  const html = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="font-family:Arial,sans-serif;font-size:14px;color:#222"><tr><td>${corpoParaHtml(mensagem)}</td></tr>${resumo}<tr><td>${corpoParaHtml(fechamento)}</td></tr><tr><td style="padding-top:8px"><img src="cid:assinatura-samel" width="540" alt="Assinatura Samel" style="display:block;width:540px;max-width:100%;height:auto;border:0"></td></tr></table>`;
  return { html, textoCompleto: corpoParaTexto([mensagem.trimEnd(), fechamento].join("\n\n")) };
}