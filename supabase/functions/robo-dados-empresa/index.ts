// Dados de cobrança da empresa para integrações servidor-a-servidor (HMAC, GET, somente SELECT).
import { z } from "npm:zod@3";
import {
  ApiError,
  autenticar,
  db,
  json,
  problem,
  sha256hex,
} from "../_shared/robo-faturamento.ts";

const FUNCAO = "robo-dados-empresa";
const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const CAMPOS = [
  "id",
  "codigo_contrato",
  "cnpj",
  "razao_social",
  "tipo_financeiro",
  "tem_coparticipacao",
  "contrato_faixa_etaria",
  "faixas_etarias",
  "periodo_especifico_cobranca",
  "periodo_cobranca_inicio",
  "status_empresa",
  "contrato_suspenso",
  "data_rescisao",
  "nao_reajustado",
  "isento_reajuste",
  "config_financeira_confirmada",
].join(", ");

const QuerySchema = z.object({
  codigo_contrato: z.string().trim().min(1).max(100).optional(),
  limite: z.string().regex(/^\d{1,3}$/).transform(Number)
    .refine((valor) => valor >= 1 && valor <= 200).optional().default("100"),
  cursor: z.string().min(1).max(200).optional(),
}).strict();

type Consulta = z.output<typeof QuerySchema>;
// deno-lint-ignore no-explicit-any
type ClienteDb = any;
type LinhaEmpresa = Record<string, unknown> & { id: string };

export function codificarCursor(id: string): string {
  return btoa(id).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

export function decodificarCursor(cursor: string): string | null {
  try {
    const base64 = cursor.replaceAll("-", "+").replaceAll("_", "/");
    const id = atob(base64 + "=".repeat((4 - base64.length % 4) % 4));
    return RE_UUID.test(id) ? id : null;
  } catch (_) {
    return null;
  }
}

function valorExatoOuNull(valor: unknown): unknown {
  if (valor == null) return null;
  if (typeof valor === "string" && valor.trim() === "") return null;
  return valor;
}

export function serializarEmpresa(empresa: LinhaEmpresa) {
  const cnpj = empresa.cnpj == null ? "" : String(empresa.cnpj).replace(/\D/g, "");
  return {
    codigo_contrato: valorExatoOuNull(empresa.codigo_contrato),
    cnpj: cnpj || null,
    razao_social: valorExatoOuNull(empresa.razao_social),
    tipo_financeiro: valorExatoOuNull(empresa.tipo_financeiro),
    tem_coparticipacao: valorExatoOuNull(empresa.tem_coparticipacao),
    contrato_faixa_etaria: valorExatoOuNull(empresa.contrato_faixa_etaria),
    faixas_etarias: valorExatoOuNull(empresa.faixas_etarias),
    periodo_especifico_cobranca: valorExatoOuNull(empresa.periodo_especifico_cobranca),
    periodo_cobranca_inicio: valorExatoOuNull(empresa.periodo_cobranca_inicio),
    status_empresa: valorExatoOuNull(empresa.status_empresa),
    contrato_suspenso: valorExatoOuNull(empresa.contrato_suspenso),
    data_rescisao: valorExatoOuNull(empresa.data_rescisao),
    nao_reajustado: valorExatoOuNull(empresa.nao_reajustado),
    isento_reajuste: valorExatoOuNull(empresa.isento_reajuste),
    config_financeira_confirmada: valorExatoOuNull(empresa.config_financeira_confirmada),
  };
}

export async function consultarEmpresas(client: ClienteDb, consulta: Consulta) {
  const afterId = consulta.codigo_contrato || !consulta.cursor ? null : decodificarCursor(consulta.cursor);
  if (consulta.cursor && !consulta.codigo_contrato && !afterId) {
    throw new ApiError(400, "PARAMETRO_INVALIDO", "Parâmetro inválido", "cursor inválido", {
      campos: { cursor: ["Cursor inválido"] },
    });
  }

  let query = client.from("empresas").select(CAMPOS).order("id", { ascending: true });
  if (consulta.codigo_contrato) {
    query = query.eq("codigo_contrato", consulta.codigo_contrato);
  } else {
    if (afterId) query = query.gt("id", afterId);
    query = query.limit(consulta.limite + 1);
  }

  const { data, error } = await query;
  if (error) {
    throw new ApiError(500, "ERRO_INTERNO", "Erro interno", "Falha ao consultar as empresas");
  }
  const linhas = (data ?? []) as LinhaEmpresa[];
  if (consulta.codigo_contrato && linhas.length === 0) {
    throw new ApiError(404, "EMPRESA_NAO_ENCONTRADA", "Não encontrado", "Nenhuma empresa com esse codigo_contrato");
  }

  if (consulta.codigo_contrato) {
    return { data: linhas.map(serializarEmpresa), proximo_cursor: null };
  }

  const pagina = linhas.slice(0, consulta.limite);
  const ultimo = pagina.at(-1);
  return {
    data: pagina.map(serializarEmpresa),
    proximo_cursor: linhas.length > consulta.limite && ultimo ? codificarCursor(ultimo.id) : null,
  };
}

export function criarHandler(clientProvider: () => ClienteDb = db) {
  return async function handler(req: Request): Promise<Response> {
    const cidIn = req.headers.get("X-Correlation-Id");
    const correlationId = cidIn && cidIn.length <= 100 ? cidIn : crypto.randomUUID();
    try {
      if (req.method !== "GET") {
        throw new ApiError(405, "METODO_NAO_PERMITIDO", "Método não permitido", "Somente GET");
      }
      const url = await autenticar(req, FUNCAO, await sha256hex(""));
      const parsed = QuerySchema.safeParse(Object.fromEntries(url.searchParams));
      if (!parsed.success) {
        throw new ApiError(400, "PARAMETRO_INVALIDO", "Parâmetro inválido", "Revise os parâmetros da consulta", {
          campos: parsed.error.flatten().fieldErrors,
        });
      }
      const resposta = await consultarEmpresas(clientProvider(), parsed.data);
      return json(resposta, correlationId);
    } catch (e) {
      const err = e instanceof ApiError ? e : new ApiError(500, "ERRO_INTERNO", "Erro interno", "Erro inesperado");
      if (!(e instanceof ApiError)) {
        console.error(JSON.stringify({ nivel: "erro", erro: String(e), correlation_id: correlationId }));
      }
      return problem(err, correlationId);
    }
  };
}

export const handler = criarHandler();
if (import.meta.main) Deno.serve(handler);
