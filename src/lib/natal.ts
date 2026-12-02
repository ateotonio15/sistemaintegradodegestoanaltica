/** Tema natalino ativo de 1º de dezembro até 6 de janeiro (Dia de Reis). */
export function periodoNatalino(data: Date = new Date()): boolean {
  const m = data.getMonth();
  const d = data.getDate();
  return m === 11 || (m === 0 && d <= 6);
}
export const NATAL_OCULTO_KEY = "siga-natal-oculto";

/** Calendário fixo de dezembro: dias alcançados, inclusive hoje, nunca reacendem. */
export function luzinhasCalendario(data: Date = new Date()) {
  const diaAlcancado = data.getMonth() === 11 ? data.getDate() : data.getMonth() === 0 ? 31 : 0;
  return Array.from({ length: 30 }, (_, i) => ({
    dia: i + 1,
    apagada: i + 1 <= diaAlcancado,
    comemorativa: i + 1 === 25 || i + 1 === 30,
  }));
}

/** Datas em que as luzinhas vão se apagando, da esquerda para a direita. */
export function diaApagarLuzinhas(data: Date = new Date()): boolean {
  return data.getMonth() === 11 && (data.getDate() === 25 || data.getDate() === 30);
}
/** Atraso (em segundos) de cada luzinha na sequência: apaga uma por vez, da esquerda para a direita. */
export const LUZINHA_ATRASO_POR_POSICAO = 0.12;
export function atrasoApagarLuzinha(posicao: number): number {
  return posicao * LUZINHA_ATRASO_POR_POSICAO;
}
/** Duração total (em milissegundos) da sequência de apagar as luzinhas. */
export function duracaoApagarLuzinhas(qtd: number): number {
  return Math.round(qtd * LUZINHA_ATRASO_POR_POSICAO * 1000) + 700;
}

/** Fase de Ano Novo: 26/12 a 06/01. */
export function periodoAnoNovo(data: Date = new Date()): boolean {
  return (data.getMonth() === 11 && data.getDate() >= 26) || (data.getMonth() === 0 && data.getDate() <= 6);
}
/** Ano que está chegando (ou que acabou de começar). */
export function anoNovo(data: Date = new Date()): number {
  return data.getMonth() === 11 ? data.getFullYear() + 1 : data.getFullYear();
}
export const MENSAGEM_NATAL_PADRAO =
  "Que este Natal traga paz, saúde e alegria para você e sua família. Obrigado por cada dia de dedicação ao longo deste ano. Que o novo ano venha cheio de conquistas para todos nós!";
export const NATAL_DICA_KEY = "siga-natal-dica-vista";

export type ContagemAteNatal = {
  evento: "natal" | "ano-novo";
  /** Dias de calendário até o evento (0 no próprio dia). */
  dias: number;
  /** Tempo até a próxima meia-noite, para o relógio ao vivo. */
  horas: number;
  minutos: number;
  segundos: number;
  /** true quando hoje é o próprio dia do evento. */
  ehHoje: boolean;
};

/**
 * Contagem do período natalino:
 * 01–24/12 conta para o Natal; 25/12 é o dia do Natal;
 * 26–31/12 conta para o Ano Novo; 01/01 é o dia do Ano Novo;
 * 02–06/01 recomeça a contagem para o próximo Natal.
 */
export function contagemAteNatal(agora: Date = new Date()): ContagemAteNatal | null {
  if (!periodoNatalino(agora)) return null;
  const m = agora.getMonth();
  const d = agora.getDate();
  const y = agora.getFullYear();
  let alvo: Date;
  let evento: "natal" | "ano-novo";
  let ehHoje = false;
  if (m === 11 && d <= 25) {
    evento = "natal";
    alvo = new Date(y, 11, 25);
    ehHoje = d === 25;
  } else if (m === 11) {
    evento = "ano-novo";
    alvo = new Date(y + 1, 0, 1);
  } else if (d === 1) {
    evento = "ano-novo";
    alvo = new Date(y, 0, 1);
    ehHoje = true;
  } else {
    evento = "natal";
    alvo = new Date(y, 11, 25);
  }
  const hojeMeioDia = new Date(y, m, d).getTime();
  const dias = Math.max(0, Math.round((alvo.getTime() - hojeMeioDia) / 86_400_000));
  let ms = ehHoje ? 0 : Math.max(0, hojeMeioDia + 86_400_000 - agora.getTime());
  const horas = Math.floor(ms / 3_600_000);
  ms -= horas * 3_600_000;
  const minutos = Math.floor(ms / 60_000);
  ms -= minutos * 60_000;
  const segundos = Math.floor(ms / 1_000);
  return { evento, dias, horas, minutos, segundos, ehHoje };
}
