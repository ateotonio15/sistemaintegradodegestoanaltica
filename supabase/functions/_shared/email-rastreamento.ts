/**
 * Marca invisível de leitura de e-mail.
 *
 * Cada e-mail enviado ganha uma linha em `email_rastreamentos`; o corpo do e-mail
 * carrega um pixel de 1x1 apontando para a função pública `rastrear-email`.
 * A linha é gravada antes do SMTP e nunca é editada por quem usa o sistema.
 */

export type RastreioEmailDados = {
  envioId: string;
  movimentacaoId?: string | null;
  empresaId?: string | null;
  contrato?: string | null;
  competencia?: string | null;
  periodo?: string | null;
  assunto?: string | null;
  destinatarios: string[];
  /** Endereço para onde um clique na marca leva; ausente = clique não rastreado. */
  link?: string | null;
};

/** Linha a gravar em `email_rastreamentos`. Destinatários repetidos aparecem uma só vez, em minúsculas. */
export function montarLinhaRastreio(dados: RastreioEmailDados) {
  const destinatarios = [...new Set(dados.destinatarios.map(d => String(d ?? "").trim().toLowerCase()).filter(Boolean))];
  return {
    envio_id: dados.envioId,
    movimentacao_id: dados.movimentacaoId ?? null,
    empresa_id: dados.empresaId ?? null,
    contrato: dados.contrato ?? null,
    competencia: dados.competencia ?? null,
    periodo: dados.periodo ?? null,
    assunto: dados.assunto ?? null,
    destinatarios: destinatarios.join(", "),
    link: dados.link ?? null,
  };
}

/** Endereço da marca invisível; o token é o id da linha criada. */
export function urlPixelRastreio(baseUrl: string, token: string): string {
  const base = String(baseUrl ?? "").replace(/\/+$/, "");
  return `${base}/functions/v1/rastrear-email?t=${encodeURIComponent(String(token ?? ""))}`;
}

/** Só aceita URLs seguras de marca; qualquer outra coisa é descartada. */
export function urlPixelConfiavel(url: string | null | undefined): string | null {
  const valor = String(url ?? "").trim();
  if (!valor) return null;
  if (!/^https:\/\//i.test(valor)) return null;
  if (/["'<>\\\s]/.test(valor)) return null;
  return valor;
}
