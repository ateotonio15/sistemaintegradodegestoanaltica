// Regras puras da Conferência CADSUS (Etapa 5 — Vidas Ativas). Sem rede e sem banco: testável.
export const ORIGEM_CADSUS = "Integração Samel / CADSUS";

export const soDigitos = (v: unknown) => String(v ?? "").replace(/\D/g, "");
export const formatarCpf = (c: string) => `${c.slice(0, 3)}.${c.slice(3, 6)}.${c.slice(6, 9)}-${c.slice(9)}`;
export const mascararCpf = (c: string) => `***.***.***-${c.slice(-2)}`;

export function cpfValido(c: string): boolean {
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
  const calc = (n: number) => { let s = 0; for (let i = 0; i < n; i++) s += +c[i] * (n + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  return calc(9) === +c[9] && calc(10) === +c[10];
}

/** Data de nascimento real, entre 1900 e hoje, devolvida como DD/MM/YYYY; senão null. */
export function dataNascBr(v: unknown, hoje = new Date()): string | null {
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

/** CNS só vale com exatamente 15 dígitos. */
export function cnsCompleto(v: unknown): string | null {
  const d = soDigitos(v);
  return d.length === 15 ? d : null;
}

/** O serviço da Samel devolve o cartão em json.data.cns. */
export function extrairCns(json: unknown): string | null {
  return cnsCompleto((json as { data?: { cns?: unknown } } | null)?.data?.cns);
}

export type Consulta =
  | { tipo: "localizado"; cns: string }
  | { tipo: "nao_localizado" }
  | { tipo: "indisponivel" };

export type StatusConsulta = "cns_preenchido" | "cns_conferido" | "cns_divergente" | "nao_localizado" | "indisponivel";

/** Compara o cartão do layout com o do CADSUS. Nunca substitui um CNS completo em silêncio. */
export function classificar(cnsLayout: unknown, c: Consulta): StatusConsulta {
  if (c.tipo === "indisponivel") return "indisponivel";
  if (c.tipo === "nao_localizado") return "nao_localizado";
  const layout = cnsCompleto(cnsLayout);
  if (!layout) return "cns_preenchido";
  return layout === c.cns ? "cns_conferido" : "cns_divergente";
}

export const RESULTADO: Record<StatusConsulta, string> = {
  cns_preenchido: "CNS localizado automaticamente",
  cns_conferido: "CNS conferido",
  cns_divergente: "CNS divergente",
  nao_localizado: "Cadastro não localizado no CADSUS",
  indisponivel: "Consulta indisponível",
};

/** Mesmo CPF + nascimento no mesmo processamento: uma consulta só. Falha técnica nunca vira erro cadastral. */
export function semRepetir<T>(consultar: (cpf: string, nasc: string) => Promise<T>, falha: T) {
  const feitas = new Map<string, Promise<T>>();
  return (cpf: string, nasc: string) => {
    const k = `${cpf}|${nasc}`;
    let p = feitas.get(k);
    if (!p) { p = consultar(cpf, nasc).catch(() => falha); feitas.set(k, p); }
    return p;
  };
}

/** Fila controlada: no máximo `limite` consultas ao mesmo tempo, mantendo a ordem. */
export async function emFila<T, R>(itens: T[], limite: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(itens.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(limite, itens.length) }, async () => {
    while (i < itens.length) { const n = i++; out[n] = await fn(itens[n]); }
  }));
  return out;
}
