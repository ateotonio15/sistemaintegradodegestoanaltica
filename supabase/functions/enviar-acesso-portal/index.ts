import { ASSINATURA_PADRAO_B64 } from "./assinatura-padrao.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { enviarSmtp } from "../_shared/smtp.ts";
import { montarVariaveis, renderizarModelo, temVariavel } from "../_shared/email-modelo-render.ts";
import { montarLayoutRelatorio } from "../_shared/relatorio-email-layout.ts";
import { montarLinhaRastreio, urlPixelRastreio } from "../_shared/email-rastreamento.ts";
import { decodificarAnexosEnvioPortal, MAX_ANEXOS_PORTAL, MAX_BYTES_ANEXOS_PORTAL } from "../_shared/portal-email-anexos.ts";

// Envia o e-mail de acesso ao Portal (manual + usuário/senha) para uma empresa por chamada.
const Body = z.object({
  empresa_id: z.string().uuid(),
  assunto: z.string().trim().min(3).max(300),
  corpo: z.string().trim().min(10).max(20000),
  fechamento: z.string().max(2000).nullable().optional(),
  fonte: z.string().max(40).optional(),
  anexos: z.array(z.object({ nome: z.string().min(1).max(180), base64: z.string().max(Math.ceil(MAX_BYTES_ANEXOS_PORTAL / 3) * 4) })).max(MAX_ANEXOS_PORTAL).optional().default([]),
});
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const hoje = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Manaus" }).format(new Date());
const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

export const handler = async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const auth = req.headers.get("Authorization") ?? "";
    const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: u } = await userClient.auth.getUser(auth.replace("Bearer ", ""));
    if (!u.user) return json({ error: "Sessão inválida" }, 401);
    const { data: roles } = await admin.from("user_roles").select("role").eq("user_id", u.user.id);
    const papeis = (roles ?? []).map((r: { role: string }) => r.role);
    if (!papeis.some(p => ["admin", "comum", "administradoras"].includes(p))) return json({ error: "Sem permissão para enviar" }, 403);
    const parsed = Body.safeParse(await req.json());
    if (!parsed.success) return json({ error: "Dados inválidos" }, 400);
    const { empresa_id, assunto: assuntoModelo, corpo, fechamento, fonte } = parsed.data;
    let anexosAdicionais: ReturnType<typeof decodificarAnexosEnvioPortal>;
    try { anexosAdicionais = decodificarAnexosEnvioPortal(parsed.data.anexos); }
    catch (e) { return json({ error: e instanceof Error ? e.message : "Anexos inválidos" }, 400); }

    // Leituras com a permissão de quem envia.
    const { data: acesso } = await userClient.from("portal_acessos").select("id, usuario, senha_inicial, email_destino").eq("empresa_id", empresa_id).maybeSingle();
    if (!acesso?.usuario || !acesso?.senha_inicial) return json({ error: "Usuário e senha não preenchidos" }, 400);
    const { data: emp } = await userClient.from("empresas").select("id, nome, razao_social, codigo_contrato, responsavel_contrato, email_empresa, status_empresa").eq("id", empresa_id).maybeSingle();
    if (!emp || emp.status_empresa !== "Ativa") return json({ error: "Empresa não encontrada ou inativa" }, 400);
    const { data: ult } = await userClient.from("movimentacao_relatorios").select("destinatarios, atualizado_em, movimentacoes!inner(empresa_id)")
      .eq("movimentacoes.empresa_id", empresa_id).neq("destinatarios", "").order("atualizado_em", { ascending: false }).limit(1);
    const bruto = acesso.email_destino?.trim() || (ult?.[0] as any)?.destinatarios || emp.email_empresa || "";
    const para = [...new Set(String(bruto).split(/[,;\s]+/).map(e => e.trim()).filter(e => EMAIL.test(e)))];
    if (!para.length) return json({ error: "Empresa sem e-mail de destino" }, 400);

    const dados = { ...montarVariaveis({ empresa: emp.nome, razaoSocial: emp.razao_social, contrato: emp.codigo_contrato, responsavelContrato: emp.responsavel_contrato, hojeISO: hoje() }),
      portal_url: "https://portalempresa.samel.com.br/#/login", portal_usuario: acesso.usuario, portal_senha_inicial: acesso.senha_inicial };
    const r = renderizarModelo({ assunto: assuntoModelo, corpo, fechamento: fechamento ?? null }, dados);
    if (temVariavel(r.assunto) || temVariavel(r.corpo) || temVariavel(r.fechamento ?? "")) return json({ error: "O texto tem variável desconhecida" }, 400);
    if (r.faltando.length) return json({ error: `Falta preencher: ${r.faltando.join(", ")}` }, 400);

    const { data: manual, error: erroManual } = await admin.storage.from("manual-portal").download("Manual_Portal_Samel.pdf");
    if (erroManual || !manual) return json({ error: "Manual do Portal indisponível" }, 500);

    const { data: proprio } = await admin.from("config_email_remetente_usuario").select("nome_remetente, email_remetente, email_resposta, assinatura_path").eq("user_id", u.user.id).maybeSingle();
    const { data: geral } = await admin.from("config_email_relatorios").select("nome_remetente, email_remetente, email_resposta").eq("id", 1).maybeSingle();
    const rem = ((papeis.includes("comum") || papeis.includes("administradoras")) && proprio) ? proprio : geral;
    const fromEmail = rem?.email_remetente || Deno.env.get("SMTP_USER")!;
    const replyTo = rem?.email_resposta || rem?.email_remetente || null;
    let assinatura: Uint8Array | null = null; let mime = "image/png";
    const path = ((papeis.includes("comum") || papeis.includes("administradoras")) && (proprio as any)?.assinatura_path) ? String((proprio as any).assinatura_path) : null;
    if (path && /^[0-9a-f-]{36}\.(png|jpg)$/.test(path)) {
      const { data: blob } = await admin.storage.from("assinaturas-email").download(path);
      if (blob) { assinatura = new Uint8Array(await blob.arrayBuffer()); mime = path.endsWith(".jpg") ? "image/jpeg" : "image/png"; }
    }
    if (!assinatura) assinatura = Uint8Array.from(atob(ASSINATURA_PADRAO_B64), c => c.charCodeAt(0));

    let rastreioId: string | null = null; let pixel: string | null = null;
    try {
      const { data: linha } = await admin.from("email_rastreamentos").insert({ ...montarLinhaRastreio({ envioId: crypto.randomUUID(), empresaId: empresa_id, contrato: String(emp.codigo_contrato ?? ""), assunto: r.assunto, destinatarios: para }), user_id: u.user.id }).select("id").single();
      if (linha?.id) { rastreioId = String(linha.id); pixel = urlPixelRastreio(url, rastreioId); }
    } catch { /* rastreio nunca bloqueia */ }
    const { html, textoCompleto } = montarLayoutRelatorio(r.corpo, null, { fonte: fonte ?? "Calibri", fechamento: r.fechamento, pixel });
    try {
      await enviarSmtp({ fromNome: rem?.nome_remetente || "Samel", fromEmail, replyTo, para, cc: [],
        bcc: [...new Set([fromEmail, replyTo].filter((e): e is string => !!e && /@/.test(e)))], assunto: r.assunto, html, texto: textoCompleto,
        anexos: [{ nome: "Manual_Portal_Samel.pdf", mime: "application/pdf", conteudo: new Uint8Array(await manual.arrayBuffer()) }, ...anexosAdicionais],
        inline: [{ cid: "assinatura-samel", nome: "assinatura.png", mime, conteudo: assinatura }] });
    } catch {
      if (rastreioId) await admin.from("email_rastreamentos").delete().eq("id", rastreioId);
      return json({ error: "Não foi possível enviar o e-mail. Tente novamente mais tarde." }, 200);
    }
    await admin.from("portal_acessos").update({ enviado_em: new Date().toISOString(), rastreamento_id: rastreioId }).eq("id", acesso.id);
    return json({ ok: true, para });
  } catch {
    return json({ error: "Não foi possível processar o envio do e-mail. Tente novamente mais tarde." }, 500);
  }
};
Deno.serve(handler);
