import { corpoParaHtml, corpoParaTexto, cssFonteEmail } from "./email-modelo-render.ts";

const LINHA_FECHAMENTO = /^\s*(?:\*\*)?(?:Permanecerei à disposição\.|Cordialmente,?)(?:\*\*)?\s*$/i;

export const temFechamentoRelatorio = (texto: string) => texto.split("\n").some(l => LINHA_FECHAMENTO.test(l));

/** Separa somente a despedida final, sem alterar o conteúdo do modelo escolhido. */
export function separarFechamentoRelatorio(texto: string) {
  const linhas = texto.split("\n");
  const inicio = linhas.findIndex(l => LINHA_FECHAMENTO.test(l));
  if (inicio < 0) return { mensagem: texto, fechamento: "Permanecerei à disposição.\n\nCordialmente," };
  return { mensagem: linhas.slice(0, inicio).join("\n"), fechamento: linhas.slice(inicio).join("\n") };
}

/** Tabelas de apresentação mantêm os blocos separados inclusive no Outlook. */
export function montarLayoutRelatorio(texto: string, cidResumo: string | null, opcoes: { fonte?: string | null; fechamento?: string | null } = {}) {
  const partes = separarFechamentoRelatorio(texto);
  const mensagem = partes.mensagem;
  // Null mantém o comportamento dos modelos antigos; texto vazio remove a despedida.
  const fechamento = opcoes.fechamento == null ? partes.fechamento : opcoes.fechamento;
  const resumo = cidResumo
    ? `<tr><td style="padding:8px 0 20px"><img src="cid:${cidResumo}" width="700" alt="Resumo do relatório" style="display:block;width:700px;max-width:100%;height:auto;border:0"></td></tr>`
    : "";
  const blocoFechamento = fechamento.trim() ? `<tr><td>${corpoParaHtml(fechamento)}</td></tr>` : "";
  const html = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="font-family:${cssFonteEmail(opcoes.fonte)};font-size:14px;color:#222"><tr><td>${corpoParaHtml(mensagem)}</td></tr>${resumo}${blocoFechamento}<tr><td style="padding-top:8px"><img src="cid:assinatura-samel" width="540" alt="Assinatura Samel" style="display:block;width:540px;max-width:100%;height:auto;border:0"></td></tr></table>`;
  const textoCompleto = corpoParaTexto(fechamento.trim() ? [mensagem.trimEnd(), fechamento].join("\n\n") : mensagem.trimEnd());
  return { html, textoCompleto };
}

/**
 * Decide a despedida final ("Texto acima da assinatura") de um envio.
 * Prioridade: texto digitado neste envio > despedida escrita dentro do corpo editado > despedida do modelo.
 * Texto vazio remove a despedida; null/ausente mantém o comportamento do modelo.
 */
export function resolverFechamentoEnvio(opcoes: {
  fechamentoEditado?: string | null;
  corpoEditado?: string | null;
  fechamentoModelo?: string | null;
  texto: string;
}): string {
  if (typeof opcoes.fechamentoEditado === "string") return opcoes.fechamentoEditado;
  const partes = separarFechamentoRelatorio(opcoes.texto);
  if (typeof opcoes.corpoEditado === "string" && temFechamentoRelatorio(opcoes.corpoEditado)) return partes.fechamento;
  return opcoes.fechamentoModelo ?? partes.fechamento;
}