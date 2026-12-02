import { cpfValidoLocal, normalizarCpf } from "./cpf-status";
import { periodoAnterior } from "./relatorio-atendimentos";
import { parseObservacaoPlantao } from "./plantoes-observacao";

export const BI_VERSION = "1.0";
export const TIPOS_BI = ["Consulta", "Exame", "Outros", "Reclamação", "Não informado"];
export const CANAIS_BI = ["Presencial", "WhatsApp", "Não informado"];
export const STATUS_BI = ["Pendente", "Em andamento", "Resolvido", "Cancelado", "Não informado"];
export const RECORRENCIA_BI = ["1 atendimento", "2 atendimentos", "3 atendimentos", "4 ou mais atendimentos"];
export const DIAS_BI = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
export interface FontePlantaoBI {
  id: string; hora: string | null; nome_cliente: string; cpf: string | null;
  assunto: string | null; resolvido: boolean; observacao: string | null;
  motivo: string | null; especialidade: string | null; classificacao_origem: string | null;
  created_at: string;
  plantao: { data: string; empresa_id: string; empresa: { nome: string } | null };
}
export interface RegistroBI {
  id: string; data: string; dia: string; hora: string; horaCheia: string;
  nome: string; cpf: string; cpfValido: boolean; matricula: string; empresa: string;
  tipo: string; canal: string; status: string; assuntoOriginal: string;
  assunto: string; natureza: string; origem: string; observacao: string; abertura: string;
  problemas: string[];
}
export interface EscopoBI { empresaId: string; empresa: string; de: string; ate: string }
export interface ClassificacaoBI { assunto: string; natureza: string; origem: string }
export type ClassificadorBI = (motivo: string | null, especialidade: string | null, origem: string | null) => ClassificacaoBI;

export function dataLocalBI(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.getFullYear() === Number(m[1]) && d.getMonth() === Number(m[2]) - 1 && d.getDate() === Number(m[3]) ? d : null;
}
export const isoLocalBI = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function diasPeriodoBI(de: string, ate: string): string[] {
  const d = dataLocalBI(de), fim = dataLocalBI(ate);
  if (!d || !fim || fim < d) throw new Error("Período inválido.");
  const dias: string[] = [];
  while (d <= fim) { dias.push(isoLocalBI(d)); d.setDate(d.getDate() + 1); }
  return dias;
}

export function prepararBaseBI(fontes: FontePlantaoBI[], escopo: EscopoBI, classificar: ClassificadorBI) {
  diasPeriodoBI(escopo.de, escopo.ate);
  if (!escopo.empresaId || escopo.empresaId === "all") throw new Error("Selecione uma empresa para exportar o BI.");
  const vistos = new Set<string>();
  let duplicados = 0, foraEscopo = 0;
  const rows: RegistroBI[] = [];
  for (const r of fontes) {
    if (!r.plantao || r.plantao.empresa_id !== escopo.empresaId || !dataLocalBI(r.plantao.data) || r.plantao.data < escopo.de || r.plantao.data > escopo.ate) { foraEscopo++; continue; }
    if (!r.id || vistos.has(r.id)) { duplicados++; continue; }
    vistos.add(r.id);
    const problemas: string[] = [];
    const p = (r.assunto ?? "").split("·").map((s) => s.trim());
    const rawTipo = p[0] === "Exames" ? "Exame" : p[0];
    const tipo = TIPOS_BI.includes(rawTipo) ? rawTipo : "Não informado";
    const canal = CANAIS_BI.includes(p[1]) ? p[1] : "Não informado";
    // Legacy boolean only describes resolution, never proves cancellation or progress.
    const status = STATUS_BI.includes(p[2]) ? p[2] : r.resolvido ? "Resolvido" : "Pendente";
    if (tipo === "Não informado") problemas.push("Tipo ausente ou não reconhecido");
    if (canal === "Não informado") problemas.push("Canal ausente ou não reconhecido");
    if (!STATUS_BI.includes(p[2])) problemas.push("Status legado: usado indicador resolvido");
    if (STATUS_BI.includes(p[2]) && (p[2] === "Resolvido") !== r.resolvido) problemas.push("Status e indicador resolvido divergentes");
    const horaOk = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(r.hora ?? "");
    if (!horaOk) problemas.push("Horário ausente ou inválido");
    const cpf = normalizarCpf(r.cpf), cpfValido = cpfValidoLocal(cpf);
    if (!cpfValido) problemas.push("CPF ausente ou inválido");
    if (!r.nome_cliente?.trim()) problemas.push("Nome ausente");
    const c = classificar(r.motivo, r.especialidade, r.classificacao_origem);
    if (c.assunto === "Não classificado") problemas.push("Assunto sem classificação validada");
    const obs = r.observacao ?? "";
    const { matricula } = parseObservacaoPlantao(obs);
    rows.push({ id: r.id, data: r.plantao.data, dia: DIAS_BI[dataLocalBI(r.plantao.data)?.getDay() ?? 0],
      hora: horaOk ? (r.hora ?? "").slice(0, 5) : "", horaCheia: horaOk ? `${(r.hora ?? "").slice(0, 2)}h` : "Não informado",
      nome: r.nome_cliente ?? "", cpf, cpfValido, matricula, empresa: escopo.empresa,
      tipo, canal, status, assuntoOriginal: r.assunto ?? "", assunto: c.assunto, natureza: c.natureza, origem: c.origem,
      observacao: obs, abertura: r.created_at, problemas });
  }
  rows.sort((a, b) => a.data.localeCompare(b.data) || a.hora.localeCompare(b.hora) || a.id.localeCompare(b.id));
  return { rows, duplicados, foraEscopo, revisao: rows.filter((r) => r.problemas.length).length };
}

export function clientesBI(rows: RegistroBI[]) {
  const mapa = new Map<string, RegistroBI[]>();
  rows.filter((r) => r.cpfValido).forEach((r) => mapa.set(r.cpf, [...(mapa.get(r.cpf) ?? []), r]));
  return [...mapa.entries()].map(([cpf, registros]) => {
    const ordenados = [...registros].sort((a, b) => `${a.data} ${a.hora}`.localeCompare(`${b.data} ${b.hora}`));
    const tempos = ordenados.filter((r) => r.hora).map((r) => new Date(`${r.data}T${r.hora}:00`).getTime());
    const intervalos = tempos.slice(1).map((t, i) => (t - tempos[i]) / 86400000);
    return { cpf, nome: ordenados[0]?.nome ?? "", matricula: ordenados[0]?.matricula ?? "", qtd: registros.length,
      primeiro: ordenados[0]?.data ?? "", ultimo: ordenados.at(-1)?.data ?? "",
      assuntos: [...new Set(registros.map((r) => r.assunto))].join("; "),
      classe: RECORRENCIA_BI[Math.min(registros.length, 4) - 1],
      intervaloDias: intervalos.length ? intervalos.reduce((a, b) => a + b, 0) / intervalos.length : null };
  }).sort((a, b) => b.qtd - a.qtd || a.cpf.localeCompare(b.cpf));
}

export function resumoBI(rows: RegistroBI[]) {
  const clientes = clientesBI(rows), dias = new Set(rows.map((r) => r.data)).size;
  const por = (k: "tipo" | "canal" | "status" | "assunto" | "natureza" | "horaCheia" | "dia") => {
    const m = new Map<string, number>(); rows.forEach((r) => m.set(r[k], (m.get(r[k]) ?? 0) + 1));
    return [...m].map(([nome, qtd]) => ({ nome, qtd })).sort((a, b) => b.qtd - a.qtd || a.nome.localeCompare(b.nome));
  };
  const resolvidos = rows.filter((r) => r.status === "Resolvido").length;
  const denominador = rows.filter((r) => ["Resolvido", "Pendente", "Em andamento"].includes(r.status)).length;
  const recorrentes = clientes.filter((c) => c.qtd >= 2).length;
  return { total: rows.length, clientes: clientes.length, recorrentes, dias,
    media: dias ? rows.length / dias : 0, resolvidos, denominador,
    resolucao: denominador ? resolvidos / denominador : null,
    recorrencia: clientes.length ? recorrentes / clientes.length : null,
    canais: por("canal"), tipos: por("tipo"), status: por("status"), assuntos: por("assunto"), naturezas: por("natureza"), horas: por("horaCheia"), semana: por("dia") };
}

/** Suppress the whole partition if any positive cell is below k. This also prevents
 * recovery by subtracting visible sibling counts from its total. No hidden originals. */
export function protegerParticaoBI(valores: number[], minimo = 5): (number | null)[] {
  if (valores.some((n) => n > 0 && n < minimo)) return valores.map(() => null);
  return valores.map((n) => n === 0 ? 0 : n);
}
export const nomeArquivoBI = (e: EscopoBI, versao: "completo" | "gerencial") => {
  const nome = e.empresa.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_|_$/g, "");
  const fmt = (s: string) => s.split("-").reverse().join("-");
  return `${nome}_BI_${versao.toUpperCase()}_${fmt(e.de)}_A_${fmt(e.ate)}_v${BI_VERSION}.xlsx`;
};
export { periodoAnterior };