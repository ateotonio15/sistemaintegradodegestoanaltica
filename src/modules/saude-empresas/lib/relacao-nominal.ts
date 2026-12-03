/**
 * Relação nominal dos colaboradores triados (dado de saúde identificado — LGPD).
 * Usada somente quando o usuário marca "Incluir relação nominal dos colaboradores".
 */
import { classificarGlicemia, classificarPa, PA_ALTERADAS, type PaCategoria } from "./saude-rules";

export type GrupoPrioridade = "prioridade" | "atencao" | "esperado";
export const GRUPOS_ORDEM: GrupoPrioridade[] = ["prioridade", "atencao", "esperado"];
export const GRUPO_TITULO: Record<GrupoPrioridade, string> = {
  prioridade: "Prioridade clínica", atencao: "Atenção", esperado: "Dentro do esperado",
};
export const LINHAS_POR_SLIDE = 10;

export interface OpcoesRelacao { incluirRelacao: boolean; somenteEncaminhados: boolean; cpfMascarado: boolean }
export const OPCOES_PADRAO: OpcoesRelacao = { incluirRelacao: true, somenteEncaminhados: false, cpfMascarado: false };

export interface TriagemNominal {
  nome?: string | null; cpf?: string | null;
  pas_mmhg: number | null; pad_mmhg: number | null; glicemia_mg_dl: number | null; jejum?: boolean | null;
}

export type GliRotulo = "Normal" | "Pré-diabetes" | "Alterada pós-prandial" | "Diabetes" | "Não realizado";
export type PaRotulo = "Ótima" | "Normal" | "PA Elevada" | "Hipertensão Estágio 1" | "Hipertensão Estágio 2" | "Hipertensão Estágio 3" | "Não realizado";

export interface LinhaNominal {
  nome: string; cpf: string | null;
  pa: string; paClasse: PaRotulo;
  glicemia: string; gliClasse: GliRotulo;
  encaminhado: boolean; situacao: "Necessidade de acompanhamento" | "Dentro do esperado";
  grupo: GrupoPrioridade;
}

const MINUSCULAS = new Set(["da", "de", "do", "das", "dos", "e"]);
/** "ADRIANA COELHO DOS SANTOS" → "Adriana Coelho dos Santos". */
export function nomeProprio(nome?: string | null): string {
  return (nome ?? "").trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR").split(" ")
    .map((p, i) => (i > 0 && MINUSCULAS.has(p) ? p : p.charAt(0).toLocaleUpperCase("pt-BR") + p.slice(1)))
    .join(" ");
}

/** 12366431299 → "***.664.312-**". Nunca devolve o CPF completo. */
export function mascararCpf(cpf?: string | null): string | null {
  const d = (cpf ?? "").replace(/\D/g, "");
  if (d.length !== 11) return null;
  return `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**`;
}

const GLI_ROTULO: Record<string, GliRotulo> = {
  Normal: "Normal", "Pré-Diabetes": "Pré-diabetes", "Alterada pós-prandial": "Alterada pós-prandial", Diabetes: "Diabetes",
};

export function linhaNominal(t: TriagemNominal, cpfMascarado: boolean): LinhaNominal {
  const paClasse = classificarPa(t.pas_mmhg, t.pad_mmhg) as PaCategoria;
  const gli = classificarGlicemia(t.glicemia_mg_dl, !!t.jejum);
  const gliClasse: GliRotulo = gli ? GLI_ROTULO[gli] : "Não realizado";
  // Mesma regra de encaminhamento das contagens da apresentação.
  const encaminhado = PA_ALTERADAS.includes(paClasse) || (!!gli && gli !== "Normal");
  const grave = paClasse === "Hipertensão Estágio 2" || paClasse === "Hipertensão Estágio 3" || gli === "Diabetes";
  const grupo: GrupoPrioridade = grave ? "prioridade" : encaminhado ? "atencao" : "esperado";
  return {
    nome: nomeProprio(t.nome), cpf: cpfMascarado ? mascararCpf(t.cpf) : null,
    pa: paClasse === "Não realizado" ? "—" : `${t.pas_mmhg}/${t.pad_mmhg}`, paClasse,
    glicemia: gli ? `${Math.round(Number(t.glicemia_mg_dl))} mg/dL` : "—", gliClasse,
    encaminhado, situacao: encaminhado ? "Necessidade de acompanhamento" : "Dentro do esperado", grupo,
  };
}

export interface PaginaRelacao { grupo: GrupoPrioridade; totalGrupo: number; continuacao: boolean; linhas: LinhaNominal[] }

/** Agrupa por prioridade, ordena alfabeticamente e pagina em no máximo 10 linhas por slide. */
export function montarRelacaoNominal(triagens: TriagemNominal[], opcoes: OpcoesRelacao): PaginaRelacao[] {
  if (!opcoes.incluirRelacao) return [];
  const linhas = triagens.map((t) => linhaNominal(t, opcoes.cpfMascarado))
    .filter((l) => !opcoes.somenteEncaminhados || l.encaminhado);
  const paginas: PaginaRelacao[] = [];
  GRUPOS_ORDEM.forEach((g) => {
    const doGrupo = linhas.filter((l) => l.grupo === g).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }));
    for (let i = 0; i < doGrupo.length; i += LINHAS_POR_SLIDE) {
      paginas.push({ grupo: g, totalGrupo: doGrupo.length, continuacao: i > 0, linhas: doGrupo.slice(i, i + LINHAS_POR_SLIDE) });
    }
  });
  return paginas;
}

export const tituloPaginaRelacao = (p: PaginaRelacao) =>
  `${GRUPO_TITULO[p.grupo]} · ${p.totalGrupo} ${p.totalGrupo === 1 ? "colaborador" : "colaboradores"}${p.continuacao ? " (continuação)" : ""}`;

/** Valores fora da faixa plausível: pedem confirmação antes de salvar. */
export function valoresImplausiveis(v: { pas?: number | null; pad?: number | null; glicemia?: number | null }): string[] {
  const out: string[] = [];
  if (v.glicemia != null && v.glicemia > 0 && (v.glicemia < 40 || v.glicemia > 600)) out.push(`Glicemia de ${v.glicemia} mg/dL está fora da faixa esperada (40 a 600 mg/dL).`);
  if (v.pas != null && v.pas > 0 && (v.pas < 70 || v.pas > 260)) out.push(`PA sistólica de ${v.pas} mmHg está fora da faixa esperada (70 a 260 mmHg).`);
  if (v.pad != null && v.pad > 0 && (v.pad < 40 || v.pad > 150)) out.push(`PA diastólica de ${v.pad} mmHg está fora da faixa esperada (40 a 150 mmHg).`);
  return out;
}
