import { formatarEnvioRelatorio } from "./relatorio-envio-historico";

export type LeituraEmail = {
  id: string;
  criado_em: string;
  aberto_em: string | null;
  aberto_vezes: number;
  cliques: number;
  ultimo_evento_em: string | null;
  suspeito: boolean;
  destinatarios: string;
};

/** Linha do e-mail mais recente; sem linhas, nada a mostrar. */
export function leituraEmailRecente(linhas: LeituraEmail[]): LeituraEmail | null {
  return [...linhas].sort((a, b) => Date.parse(b.criado_em) - Date.parse(a.criado_em))[0] ?? null;
}

export type LeituraEmailComMovimento = LeituraEmail & { movimentacao_id: string };

/** Última linha de cada movimentação, para exibir a leitura direto na lista. */
export function mapearLeiturasPorMovimentacao(linhas: LeituraEmailComMovimento[]): Map<string, LeituraEmail> {
  const mapa = new Map<string, LeituraEmail>();
  for (const l of linhas) {
    const atual = mapa.get(l.movimentacao_id);
    if (!atual || Date.parse(l.criado_em) > Date.parse(atual.criado_em)) mapa.set(l.movimentacao_id, l);
  }
  return mapa;
}

/**
 * Descreve o que a marca invisível viu. `null` = não aberta (ou imagem bloqueada),
 * nunca uma afirmação de que a empresa não leu.
 */
export function descreverLeituraEmail(linha: LeituraEmail | null | undefined): string | null {
  if (!linha || !linha.aberto_em) return null;
  const quando = formatarEnvioRelatorio(linha.aberto_em);
  const vezes = linha.aberto_vezes > 1 ? ` (${linha.aberto_vezes} vezes)` : "";
  const cliques = linha.cliques > 0 ? ` · ${linha.cliques} ${linha.cliques === 1 ? "clique" : "cliques"}` : "";
  return `Visto em ${quando}${vezes}${cliques}`;
}

/** Aviso honesto sobre o limite da marca invisível. */
export function avisoLeituraEmail(linha: LeituraEmail | null | undefined): string | null {
  if (!linha || !linha.aberto_em) return null;
  return linha.suspeito
    ? "Abertura registrada por um programa automático; pode não ter sido uma pessoa."
    : "A marca invisível não aparece quando o e-mail é lido com imagens bloqueadas.";
}
