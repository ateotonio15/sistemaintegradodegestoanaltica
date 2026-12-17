// Conferência CADSUS (Etapa 5 — Vidas Ativas): CPF + Data de Nascimento → CNS.
// Toda consulta passa por aqui; o navegador nunca fala com o serviço da Samel.
// CPF completo e credenciais nunca vão para logs.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { buscarCnsPorCpf } from "../_shared/cns-service.ts";
import {
  ORIGEM_CADSUS, RESULTADO, classificar, cnsCompleto, cpfValido, dataNascBr, emFila, formatarCpf, mascararCpf, semRepetir, soDigitos,
  type Consulta,
} from "../_shared/cadsus-conferencia.ts";

const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const CACHE_DIAS = 30;
const SIMULTANEAS = 4;
const PERFIS = ["admin", "comum", "vendas", "diretora"]; // quem opera a implantação
const CONCLUIDOS = ["cns_preenchido", "cns_conferido", "cns_divergente", "nao_localizado", "correcao_cns"];

const Item = z.object({
  linha: z.number().int(), nome: z.string().max(200), cpf: z.string().max(20),
  data_nasc: z.string().max(20).optional().nullable(), cns: z.string().max(40).optional().nullable(),
});
const Body = z.discriminatedUnion("acao", [
  z.object({ acao: z.literal("conferir"), implantacao_id: z.string().uuid().optional().nullable(), itens: z.array(Item).min(1).max(25) }),
  z.object({ acao: z.literal("escolha"), implantacao_id: z.string().uuid().optional().nullable(), item: Item, escolha: z.enum(["layout", "cadsus"]) }),
]);

async function chave(cpf: string, nasc: string) {
  const pepper = Deno.env.get("CPF_HASH_PEPPER") || "";
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${pepper}|${cpf}|${nasc}`));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("");
}

type Achado = { consulta: Consulta; origem: string };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não permitido" }, 405);
  try {
    const auth = req.headers.get("Authorization");
    const url = Deno.env.get("SUPABASE_URL")!, anon = Deno.env.get("SUPABASE_ANON_KEY")!, srv = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    if (!auth?.startsWith("Bearer ")) return json({ error: "Não autenticado" }, 401);
    const user = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: cl, error: ce } = await user.auth.getClaims(auth.slice(7));
    const uid = cl?.claims?.sub; if (ce || !uid) return json({ error: "Não autenticado" }, 401);
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "Dados inválidos" }, 400);
    const admin = createClient(url, srv);
    const { data: papeis } = await admin.from("user_roles").select("role").eq("user_id", uid);
    const perfis = (papeis ?? []).map((p: { role: string }) => p.role);
    if (!perfis.some((p) => PERFIS.includes(p))) return json({ error: "Seu perfil não pode usar a Conferência CADSUS." }, 403);
    const isAdmin = perfis.includes("admin");
    const implantacaoId = parsed.data.implantacao_id ?? null;
    if (implantacaoId) { // só para implantações que a própria pessoa enxerga
      const { data: impl } = await user.from("implantacoes_contratos").select("id").eq("id", implantacaoId).maybeSingle();
      if (!impl) return json({ error: "Implantação não encontrada." }, 403);
    }
    const desde = new Date(Date.now() - CACHE_DIAS * 864e5).toISOString();

    // Resultado já obtido (por esta pessoa, ou qualquer um para o Admin) nos últimos 30 dias.
    const jaConferido = async (k: string): Promise<Achado | null> => {
      let q = admin.from("cpf_validacoes").select("status,cns_encontrado").eq("chave_consulta", k);
      if (!isAdmin) q = q.eq("usuario_id", uid);
      const { data: prev } = await q.in("status", CONCLUIDOS).gte("consultado_em", desde).order("consultado_em", { ascending: false }).limit(1).maybeSingle();
      if (!prev) return null;
      const cns = cnsCompleto(prev.cns_encontrado);
      if (prev.status !== "nao_localizado" && !cns) return null;
      return { consulta: cns ? { tipo: "localizado", cns } : { tipo: "nao_localizado" }, origem: `${ORIGEM_CADSUS} (reaproveitada)` };
    };

    if (parsed.data.acao === "escolha") {
      const it = parsed.data.item;
      const cpf = soDigitos(it.cpf), nasc = dataNascBr(it.data_nasc), layout = cnsCompleto(it.cns);
      if (!cpfValido(cpf) || !nasc || !layout) return json({ error: "Dados inválidos" }, 400);
      const k = await chave(cpf, nasc);
      const prev = await jaConferido(k);
      // Só há o que escolher quando o CADSUS devolveu um cartão diferente do layout.
      if (prev?.consulta.tipo !== "localizado" || prev.consulta.cns === layout) return json({ error: "Não há divergência registrada para este beneficiário. Confira novamente no CADSUS." }, 409);
      const usarCadsus = parsed.data.escolha === "cadsus";
      const { data: row, error } = await admin.from("cpf_validacoes").insert({
        implantacao_id: implantacaoId, linha: it.linha, beneficiario: it.nome, cpf_mascarado: mascararCpf(cpf), usuario_id: uid, chave_consulta: k,
        status: "correcao_cns", origem: ORIGEM_CADSUS, cns_anterior: layout, cns_encontrado: prev.consulta.cns,
        resultado: usarCadsus ? "Divergência: adotado o CNS do CADSUS" : "Divergência: mantido o CNS do layout",
      }).select("consultado_em").single();
      if (error) throw error;
      return json({ ok: true, escolha: parsed.data.escolha, cns_final: usarCadsus ? prev.consulta.cns : layout, registrado_em: row.consultado_em });
    }

    const consultar = semRepetir<Achado>(async (cpf, nasc) => {
      const prev = await jaConferido(await chave(cpf, nasc));
      if (prev) return prev;
      const cns = await buscarCnsPorCpf(formatarCpf(cpf), nasc);
      return { consulta: cns ? { tipo: "localizado", cns } : { tipo: "nao_localizado" }, origem: ORIGEM_CADSUS };
    }, { consulta: { tipo: "indisponivel" }, origem: "erro_tecnico" });

    const resultados = await emFila(parsed.data.itens, SIMULTANEAS, async (it) => {
      const cpf = soDigitos(it.cpf);
      if (!cpfValido(cpf)) return { linha: it.linha, status: "cpf_invalido" }; // nunca é consultado
      const nasc = dataNascBr(it.data_nasc);
      if (!nasc) return { linha: it.linha, status: "data_invalida" }; // nunca é consultado
      const { consulta, origem } = await consultar(cpf, nasc);
      const status = classificar(it.cns, consulta);
      const encontrado = consulta.tipo === "localizado" ? consulta.cns : null;
      const { data: row, error: erroHistorico } = await admin.from("cpf_validacoes").insert({
        implantacao_id: implantacaoId, linha: it.linha, beneficiario: it.nome, cpf_mascarado: mascararCpf(cpf), usuario_id: uid,
        chave_consulta: await chave(cpf, nasc), status, origem, cns_anterior: soDigitos(it.cns) || null, cns_encontrado: encontrado, resultado: RESULTADO[status],
      }).select("consultado_em").single();
      if (erroHistorico) console.error("conferir-cadsus: histórico não gravado", erroHistorico.code); // sem dados do beneficiário
      return { linha: it.linha, status, cns_cadsus: encontrado, origem, consultado_em: row?.consultado_em ?? new Date().toISOString() };
    });
    return json({ resultados });
  } catch { return json({ error: "Consulta indisponível" }, 503); }
});
