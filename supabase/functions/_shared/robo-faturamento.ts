// Autenticação HMAC e utilidades compartilhadas pelas funções do robô de faturamento.
// Mesmo esquema da siga-api, com secret próprio (ROBO_FATURAMENTO_SECRET).
import { createClient } from "npm:@supabase/supabase-js@2";

const enc = new TextEncoder();
export const CLIENTE_ROBO = "robo-faturamento";
export const JANELA_SEGUNDOS = 300;

const hex = (buf: ArrayBuffer) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

export async function sha256hex(body: Uint8Array | string): Promise<string> {
  const bytes = typeof body === "string" ? enc.encode(body) : body;
  return hex(await crypto.subtle.digest("SHA-256", bytes as BufferSource));
}

/** Caminho canônico: a partir do nome da função (ex.: "/robo-anexar-faturamento") + query string como recebida. */
export function canonicalPath(pathname: string, search: string, funcao: string): string | null {
  const i = pathname.indexOf("/" + funcao);
  if (i < 0) return null;
  const resto = pathname.slice(i).replace(/\/+$/, "");
  if (resto !== "/" + funcao) return null;
  return resto + (search ?? "");
}

export async function assinar(secret: string, timestamp: string, method: string, path: string, bodySha256: string): Promise<string> {
  const canonical = `${timestamp}\n${method.toUpperCase()}\n${path}\n${bodySha256}`;
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return "v1=" + hex(await crypto.subtle.sign("HMAC", key, enc.encode(canonical)));
}

function iguais(a: string, b: string): boolean {
  const x = enc.encode(a), y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

export async function verificar(opts: {
  secret: string; client: string | null; timestamp: string | null; signature: string | null;
  method: string; path: string | null; bodySha256: string; agoraSeg?: number;
}): Promise<{ ok: true } | { ok: false; detail: string }> {
  if (opts.client !== CLIENTE_ROBO) return { ok: false, detail: "Cliente não autorizado" };
  if (!opts.timestamp || !/^\d{1,12}$/.test(opts.timestamp)) return { ok: false, detail: "Timestamp ausente ou inválido" };
  const agora = opts.agoraSeg ?? Math.floor(Date.now() / 1000);
  if (Math.abs(agora - Number(opts.timestamp)) > JANELA_SEGUNDOS) return { ok: false, detail: "Timestamp fora da janela de 5 minutos" };
  if (!opts.path) return { ok: false, detail: "Caminho inválido" };
  if (!opts.signature) return { ok: false, detail: "Assinatura ausente" };
  const esperado = await assinar(opts.secret, opts.timestamp, opts.method, opts.path, opts.bodySha256);
  if (!iguais(esperado, opts.signature)) return { ok: false, detail: "Assinatura inválida" };
  return { ok: true };
}

export class ApiError extends Error {
  constructor(public status: number, public code: string, public title: string, detail: string, public extra?: Record<string, unknown>) { super(detail); }
}

export function problem(err: ApiError, correlationId: string) {
  return new Response(JSON.stringify({
    type: "about:blank", title: err.title, status: err.status, code: err.code, detail: err.message,
    ...(err.extra ?? {}), correlation_id: correlationId,
  }), { status: err.status, headers: { "Content-Type": "application/problem+json", "X-Correlation-Id": correlationId } });
}

export const json = (body: unknown, correlationId: string, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "X-Correlation-Id": correlationId } });

export const RE_COMPETENCIA = /^\d{4}-(0[1-9]|1[0-2])$/;
export const RE_PERIODO = /^\d{2}-\d{2}$/;
export const bad = (detail: string) => new ApiError(400, "PARAMETRO_INVALIDO", "Parâmetro inválido", detail);

// deno-lint-ignore no-explicit-any
let _db: any = null;
export const db = () => (_db ??= createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
}));

export async function registrarLog(entry: Record<string, unknown>) {
  try {
    await db().from("robo_faturamento_log").insert(entry);
  } catch (_) { /* log nunca derruba a resposta */ }
  console.log(JSON.stringify(entry));
}

/** Autentica a requisição; devolve o caminho canônico. */
export async function autenticar(req: Request, funcao: string, bodySha256: string) {
  const secret = Deno.env.get("ROBO_FATURAMENTO_SECRET");
  if (!secret) throw new ApiError(500, "NAO_CONFIGURADO", "Não configurado", "Integração não configurada");
  const url = new URL(req.url);
  const path = canonicalPath(url.pathname, url.search, funcao);
  const r = await verificar({
    secret, client: req.headers.get("X-Siga-Client"), timestamp: req.headers.get("X-Siga-Timestamp"),
    signature: req.headers.get("X-Siga-Signature"), method: req.method, path, bodySha256,
  });
  if (!r.ok) throw new ApiError(401, "NAO_AUTORIZADO", "Não autorizado", r.detail);
  return url;
}

/** Empresa pelo contrato (e CNPJ, quando informado, conferindo apenas dígitos). */
export async function localizarEmpresa(codigo: string, cnpj: string | null) {
  const { data, error } = await db().from("empresas").select("id, cnpj").eq("codigo_contrato", codigo);
  if (error) throw new ApiError(500, "ERRO_INTERNO", "Erro interno", "Falha ao consultar a empresa");
  const lista = (data ?? []) as { id: string; cnpj: string | null }[];
  const filtradas = cnpj === null ? lista : lista.filter((e) => (e.cnpj ?? "").replace(/\D/g, "") === cnpj);
  if (lista.length === 0) throw new ApiError(404, "EMPRESA_NAO_ENCONTRADA", "Não encontrado", "Nenhuma empresa com esse codigo_contrato");
  if (filtradas.length === 0) throw new ApiError(422, "CNPJ_DIVERGENTE", "CNPJ divergente", "O CNPJ não confere com o contrato informado");
  if (filtradas.length > 1) throw new ApiError(409, "EMPRESA_AMBIGUA", "Conflito", "Mais de uma empresa com esse contrato e CNPJ");
  return filtradas[0];
}

/** Movimentações normais da empresa na competência (e período, se informado). */
export async function localizarMovimentacoes(empresaId: string, competencia: string, periodo: string | null) {
  let q = db().from("financeiro_movimentacoes").select("id, empresa_id, mes_referencia, periodo")
    .eq("empresa_id", empresaId).eq("mes_referencia", competencia).eq("tipo_lancamento", "normal");
  if (periodo) q = q.eq("periodo", periodo);
  const { data, error } = await q;
  if (error) throw new ApiError(500, "ERRO_INTERNO", "Erro interno", "Falha ao consultar a movimentação");
  return (data ?? []) as { id: string; empresa_id: string; mes_referencia: string; periodo: string }[];
}
