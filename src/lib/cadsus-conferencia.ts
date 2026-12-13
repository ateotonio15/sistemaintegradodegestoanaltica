// Conferência CADSUS da Etapa 5 (Vidas Ativas): CPF + Data de Nascimento → CNS.
// Só apresentação e montagem do resultado; a consulta em si acontece no servidor.
import { cpfValidoLocal, normalizarCpf } from "./cpf-status";

export const ORIGEM_CADSUS = "Integração Samel / CADSUS";

export type StatusCadsus =
  | "cpf_invalido" | "data_invalida"
  | "cns_preenchido" | "cns_conferido" | "cns_divergente"
  | "nao_localizado" | "indisponivel";

export const STATUS_CADSUS_LABEL: Record<StatusCadsus, string> = {
  cpf_invalido: "✕ CPF inválido",
  data_invalida: "✕ Data de nascimento inválida",
  cns_preenchido: "✓ CNS localizado automaticamente",
  cns_conferido: "✓ CNS conferido",
  cns_divergente: "⚠ CNS divergente",
  nao_localizado: "⚠ Cadastro não localizado no CADSUS",
  indisponivel: "Consulta indisponível",
};

export interface ConferenciaCadsus {
  status: StatusCadsus;
  /** Cartão como veio no layout (só dígitos). */
  cns_layout: string;
  /** Cartão devolvido pelo CADSUS, quando localizado. */
  cns_cadsus: string | null;
  /** Cartão que vale para este beneficiário depois da conferência. */
  cns_final: string;
  origem_cns: "layout" | "cadsus" | null;
  origem: string;
  consultado_em: string;
  /** Decisão de quem conferiu, quando o layout e o CADSUS divergem. */
  escolha?: "layout" | "cadsus" | null;
}

type Benef = { linha: number; cpf: string; data_nasc?: string | null; cns?: string | null; cadsus?: ConferenciaCadsus | null };

export const digitosCns = (v: unknown) => String(v ?? "").replace(/\D/g, "");
export const cnsCompleto = (v: unknown) => digitosCns(v).length === 15;
/** Mostra só os 4 últimos dígitos: ***********1234 */
export function mascararCns(v: unknown): string {
  const d = digitosCns(v);
  return d ? `${"*".repeat(Math.max(0, d.length - 4))}${d.slice(-4)}` : "—";
}

/** Data de nascimento real, entre 1900 e hoje, como DD/MM/YYYY; senão null. */
export function dataNascValida(v: unknown, hoje = new Date()): string | null {
  const s = String(v ?? "").trim();
  let d: number, m: number, a: number;
  let x = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (x) { d = +x[1]; m = +x[2]; a = +x[3]; }
  else if ((x = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) { a = +x[1]; m = +x[2]; d = +x[3]; }
  else return null;
  const dt = new Date(Date.UTC(a, m - 1, d));
  if (dt.getUTCFullYear() !== a || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  if (a < 1900 || dt.getTime() > hoje.getTime()) return null;
  return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${a}`;
}

/**
 * Conferência feita sem sair do navegador. CPF vazio fica fora (já é pendência do layout);
 * CPF ou data inválidos nunca vão para a consulta; `null` = pode consultar.
 */
export function conferenciaLocal(b: Benef, agora: string): ConferenciaCadsus | null | undefined {
  if (!normalizarCpf(b.cpf)) return undefined;
  const status: StatusCadsus | null = !cpfValidoLocal(b.cpf) ? "cpf_invalido" : !dataNascValida(b.data_nasc) ? "data_invalida" : null;
  if (!status) return null;
  const cns = digitosCns(b.cns);
  return { status, cns_layout: cns, cns_cadsus: null, cns_final: cns, origem_cns: cns ? "layout" : null, origem: "Validação local", consultado_em: agora };
}

export interface RespostaCadsus { linha: number; status: StatusCadsus; cns_cadsus?: string | null; origem?: string; consultado_em?: string }

/** Monta o resultado do beneficiário. Um CNS completo do layout nunca é trocado em silêncio. */
export function aplicarResposta(b: Benef, r: RespostaCadsus, agora: string): ConferenciaCadsus {
  const layout = digitosCns(b.cns);
  const achado = r.cns_cadsus && cnsCompleto(r.cns_cadsus) ? digitosCns(r.cns_cadsus) : null;
  const base = { status: r.status, cns_layout: layout, cns_cadsus: achado, origem: r.origem || ORIGEM_CADSUS, consultado_em: r.consultado_em || agora };
  if (r.status === "cns_preenchido" && achado) return { ...base, cns_final: achado, origem_cns: "cadsus" };
  if (r.status === "cns_divergente" && achado) {
    // A escolha anterior só continua valendo se os dois cartões forem os mesmos.
    const ant = b.cadsus;
    const escolha = ant?.status === "cns_divergente" && ant.cns_layout === layout && ant.cns_cadsus === achado ? ant.escolha ?? null : null;
    return { ...base, escolha, cns_final: escolha === "cadsus" ? achado : layout, origem_cns: escolha === "cadsus" ? "cadsus" : "layout" };
  }
  return { ...base, cns_final: layout, origem_cns: layout ? "layout" : null };
}

export function aplicarEscolha(c: ConferenciaCadsus, escolha: "layout" | "cadsus"): ConferenciaCadsus {
  if (c.status !== "cns_divergente" || !c.cns_cadsus) return c;
  return { ...c, escolha, cns_final: escolha === "cadsus" ? c.cns_cadsus : c.cns_layout, origem_cns: escolha };
}

export const localizadoCadsus = (c?: ConferenciaCadsus | null) =>
  c?.status === "cns_preenchido" || c?.status === "cns_conferido" || c?.status === "cns_divergente";
export const divergenciaAberta = (c?: ConferenciaCadsus | null) => c?.status === "cns_divergente" && !c.escolha;
/** Falha técnica: pode ser tentada de novo e nunca é erro do beneficiário. */
export const precisaNovaTentativa = (b: Benef) => b.cadsus?.status === "indisponivel";
/** Exceções que merecem destaque no card do participante. */
export const excecaoCadsus = (c?: ConferenciaCadsus | null) =>
  !!c && (c.status === "cpf_invalido" || c.status === "data_invalida" || c.status === "nao_localizado" || divergenciaAberta(c));

export interface ResumoCadsus {
  analisados: number; localizados: number; preenchidos: number; conferidos: number; divergencias: number;
  nao_localizados: number; cpf_invalidos: number; datas_invalidas: number; indisponiveis: number;
  conferido_em: string | null;
}

export function resumoCadsus(lista: Benef[]): ResumoCadsus {
  const r: ResumoCadsus = { analisados: 0, localizados: 0, preenchidos: 0, conferidos: 0, divergencias: 0, nao_localizados: 0, cpf_invalidos: 0, datas_invalidas: 0, indisponiveis: 0, conferido_em: null };
  for (const { cadsus: c } of lista) {
    if (!c) continue;
    r.analisados++;
    if (localizadoCadsus(c)) r.localizados++;
    if (c.status === "cns_preenchido") r.preenchidos++;
    else if (c.status === "cns_conferido") r.conferidos++;
    else if (c.status === "cns_divergente") { if (!c.escolha) r.divergencias++; }
    else if (c.status === "nao_localizado") r.nao_localizados++;
    else if (c.status === "cpf_invalido") r.cpf_invalidos++;
    else if (c.status === "data_invalida") r.datas_invalidas++;
    else r.indisponiveis++;
    if (!r.conferido_em || c.consultado_em > r.conferido_em) r.conferido_em = c.consultado_em;
  }
  return r;
}

/** Alertas da conferência no formato da lista de pendências; CPF e data inválidos já vêm do layout. */
export function pendenciasCadsus(lista: Benef[]) {
  const out: { linha: number; coluna: string; motivo: string; severidade: "alerta" }[] = [];
  for (const b of lista) {
    if (divergenciaAberta(b.cadsus)) out.push({ linha: b.linha, coluna: "NR CARTAO SUS", motivo: "CNS divergente do localizado no CADSUS", severidade: "alerta" });
    else if (b.cadsus?.status === "nao_localizado") out.push({ linha: b.linha, coluna: "CPF", motivo: "Cadastro não localizado no CADSUS", severidade: "alerta" });
  }
  return out;
}

export type FiltroCadsus = "todos" | "localizados" | "preenchidos" | "divergentes" | "nao_localizados" | "invalidos" | "indisponiveis";
export function filtrarCadsus(c: ConferenciaCadsus | null | undefined, f: FiltroCadsus): boolean {
  if (f === "todos") return true;
  if (!c) return false;
  if (f === "localizados") return localizadoCadsus(c);
  if (f === "preenchidos") return c.status === "cns_preenchido";
  if (f === "divergentes") return c.status === "cns_divergente";
  if (f === "nao_localizados") return c.status === "nao_localizado";
  if (f === "invalidos") return c.status === "cpf_invalido" || c.status === "data_invalida";
  return c.status === "indisponivel";
}
