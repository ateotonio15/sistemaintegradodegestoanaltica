// E-mail automático de Boas Festas para as empresas.
// Regras: todos os fechamentos da competência de dezembro do ano corrente,
// independentemente do status ou da data de envio ao financeiro. Todos os tipos de
// movimentação enviam somente no dia 23/12, no horário de Manaus. Um único envio
// por empresa por ano (tabela boas_festas_envios). Destinatários e cópias são os
// mesmos usados no envio dos relatórios da movimentação.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { enviarSmtp } from "../_shared/smtp.ts";
import { BOAS_FESTAS_JPG_B64 } from "./imagem.ts";
import { carregarAssinaturaBoasFestas } from "./assinatura.ts";
import { elegivel, selecionarCompetenciaBoasFestas } from "./regras.ts";
import { prepararRastreioBoasFestas } from "./rastreamento.ts";
import { enviarComCopiaSemMarca } from "../_shared/copia-sem-marca.ts";

const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const LIMITE_POR_EXECUCAO = 40;
const HTML = `<div style="text-align:center"><img src="cid:boasfestas" alt="Boas Festas! O Grupo Samel deseja a você, sua família e toda a sua equipe um Natal repleto de paz, amor e esperança, e um Ano Novo cheio de saúde, conquistas e realizações." style="max-width:580px;width:100%;height:auto" /></div><div style="text-align:center;margin-top:24px"><img src="cid:assinatura-boas-festas" width="580" alt="Grupo Samel — Planos de Saúde. Contato: (92) 2129-2220." style="display:block;max-width:580px;width:100%;height:auto;margin:0 auto" /></div>`;
const TEXTO = "Boas Festas!\n\nO Grupo Samel deseja a você, sua família e toda a sua equipe um Natal repleto de paz, amor e esperança, e um Ano Novo cheio de saúde, conquistas e realizações.\n\nAgradecemos pela parceria, confiança e caminhada ao nosso lado ao longo deste ano.\n\nCom carinho,\nGrupo Samel";
const lista = (t: string | null | undefined) => [...new Set((t ?? "").split(/[,;\s]+/).map(e => e.trim()).filter(e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)))];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const body = await req.json().catch(() => ({}));
    let simular = body?.simular === true;
    const { data: tk } = await db.from("config_sync").select("valor").eq("chave", "boas_festas_token").maybeSingle();
    if (!tk?.valor || req.headers.get("x-sync-token") !== tk.valor) {
      // Usuário Admin pode apenas simular (nunca dispara envios).
      const auth = req.headers.get("Authorization") ?? "";
      const { data: u } = await createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } }).auth.getUser();
      if (!u?.user) return json({ error: "Unauthorized" }, 401);
      const { data: r } = await db.from("user_roles").select("role").eq("user_id", u.user.id).eq("role", "admin").maybeSingle();
      if (!r) return json({ error: "Sem permissão" }, 403);
      simular = true;
    }

    // Teste interno: envia o cartão só para a equipe do Cadastro, sem registrar envio a empresas.
    if (body?.teste_cadastro === true && !simular) {
      const { data: rs } = await db.from("user_roles").select("user_id").eq("role", "comum");
      const ids = [...new Set((rs ?? []).map((r: any) => r.user_id))];
      const { data: rems } = await db.from("config_email_remetente_usuario").select("user_id, nome_remetente, email_remetente, email_resposta").in("user_id", ids);
      const { data: g } = await db.from("config_email_relatorios").select("nome_remetente, email_remetente, email_resposta").eq("id", 1).maybeSingle();
      const geralDe = g?.email_remetente || Deno.env.get("SMTP_USER")!;
      // Cada pessoa do Cadastro recebe o teste saindo do próprio remetente, como sairá para as empresas dela.
      const vistos = new Set<string>(); const resultado: any[] = [];
      const assinatura = await carregarAssinaturaBoasFestas();
      const imagemTeste = Uint8Array.from(atob(BOAS_FESTAS_JPG_B64), c => c.charCodeAt(0));
      for (const id of ids) {
        const r: any = (rems ?? []).find((x: any) => x.user_id === id);
        const { data: au } = await db.auth.admin.getUserById(id);
        const para = [r?.email_remetente, au?.user?.email].find(e => e && /@samel\.com\.br$/i.test(e))?.toLowerCase();
        if (!para || vistos.has(para)) continue; vistos.add(para);
        const de = r?.email_remetente || geralDe;
        try {
          await enviarSmtp({ fromNome: r?.nome_remetente || g?.nome_remetente || "Grupo Samel", fromEmail: de, replyTo: r?.email_resposta || de, para: [para],
            assunto: "[TESTE] Boas Festas! — Grupo Samel", html: HTML, texto: TEXTO, anexos: [],
            inline: [{ cid: "boasfestas", nome: "boas-festas.jpg", mime: "image/jpeg", conteudo: imagemTeste }, assinatura] });
          resultado.push({ para, de, situacao: "enviado" });
        } catch (e) { resultado.push({ para, de, situacao: "falhou", erro: String(e) }); }
      }
      if (!resultado.length) return json({ error: "Nenhum e-mail do Cadastro encontrado" }, 400);
      return json({ ok: true, teste: true, resultado });
    }

    const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Manaus" }).format(new Date());
    const ano = Number(body?.ano_teste && simular ? body.ano_teste : hoje.slice(0, 4));
    const hojeRef = simular && body?.hoje_teste ? String(body.hoje_teste) : hoje;
    if (!elegivel("", hojeRef, ano)) return json({ ok: true, motivo: "Envio às empresas somente em 23/12 (Manaus)", enviados: 0 });

    const { data: movs, error } = await selecionarCompetenciaBoasFestas(
      db.from("movimentacoes")
        .select("id, empresa_id, tipo_movimentacao, empresas(nome, codigo_contrato, tipo_movimentacao, status_empresa, responsavel_user_id)"),
      ano,
    );
    if (error) return json({ error: error.message }, 500);
    const { data: ja } = await db.from("boas_festas_envios").select("empresa_id").eq("ano", ano);
    const enviados = new Set((ja ?? []).map((r: any) => r.empresa_id));

    const porEmpresa = new Map<string, any[]>();
    for (const m of movs ?? []) {
      const emp = (m as any).empresas;
      if (!emp || emp.status_empresa === "Inativa" || enviados.has(m.empresa_id)) continue;
      const tipo = (m as any).tipo_movimentacao || emp.tipo_movimentacao || "Fechada";
      if (!elegivel(tipo, hojeRef, ano)) continue;
      porEmpresa.set(m.empresa_id, [...(porEmpresa.get(m.empresa_id) ?? []), { ...m, tipo }]);
    }

    const { data: geral } = await db.from("config_email_relatorios").select("nome_remetente, email_remetente, email_resposta").eq("id", 1).maybeSingle();
    const fromEmail = geral?.email_remetente || Deno.env.get("SMTP_USER")!;
    const replyTo = geral?.email_resposta || geral?.email_remetente || null;
    const respIds = [...new Set([...porEmpresa.values()].map(ms => ms[0].empresas?.responsavel_user_id).filter(Boolean))];
    const { data: remsResp } = respIds.length
      ? await db.from("config_email_remetente_usuario").select("user_id, nome_remetente, email_remetente, email_resposta").in("user_id", respIds)
      : { data: [] as any[] };
    // Remetente: o responsável pelo contrato (se tiver e-mail configurado); senão, o remetente geral.
    const remetenteDe = (uid: string | null) => {
      const r: any = (remsResp ?? []).find((x: any) => x.user_id === uid && x.email_remetente);
      return r ? { nome: r.nome_remetente || geral?.nome_remetente || "Grupo Samel", email: r.email_remetente, resposta: r.email_resposta || r.email_remetente }
        : { nome: geral?.nome_remetente || "Grupo Samel", email: fromEmail, resposta: replyTo };
    };
    const imagem = Uint8Array.from(atob(BOAS_FESTAS_JPG_B64), c => c.charCodeAt(0));
    const assinatura = !simular && porEmpresa.size ? await carregarAssinaturaBoasFestas() : null;
    const resultado: any[] = [];

    for (const [empresaId, ms] of [...porEmpresa].slice(0, LIMITE_POR_EXECUCAO)) {
      const emp = ms[0].empresas;
      // Destinatários: os do relatório desta movimentação; senão, o último envio de relatório da empresa.
      const { data: rels } = await db.from("movimentacao_relatorios")
        .select("movimentacao_id, destinatarios, cc, atualizado_em, movimentacoes!inner(empresa_id)")
        .eq("movimentacoes.empresa_id", empresaId).not("destinatarios", "is", null)
        .order("atualizado_em", { ascending: false }).limit(20);
      const idsDez = new Set(ms.map((m: any) => m.id));
      const comEmail = (rels ?? []).filter((r: any) => lista(r.destinatarios).length);
      const rel: any = comEmail.find((r: any) => idsDez.has(r.movimentacao_id)) ?? comEmail[0];
      const para = lista(rel?.destinatarios), cc = lista(rel?.cc).filter(e => !para.includes(e));
      const rem = remetenteDe(emp.responsavel_user_id ?? null);
      const item = { contrato: emp.codigo_contrato, empresa: emp.nome, tipo: ms[0].tipo, para, cc, remetente: rem.email };
      if (!para.length) { resultado.push({ ...item, situacao: "sem e-mail cadastrado" }); continue; }
      if (simular) { resultado.push({ ...item, situacao: "seria enviado" }); continue; }

      const { data: reserva, error: erroReserva } = await db.from("boas_festas_envios").insert({
        empresa_id: empresaId, ano, movimentacao_id: ms[0].id, tipo_movimentacao: ms[0].tipo,
        destinatarios: para.join(", "), cc: cc.join(", "), status: "enviando" }).select("id").single();
      if (erroReserva) { resultado.push({ ...item, situacao: "já registrado" }); continue; }
      const rastreio = reserva?.id ? await prepararRastreioBoasFestas(db, url, {
        envioId: reserva.id, empresaId, contrato: String(emp.codigo_contrato ?? ""),
        competencia: `${ano}-12`, assunto: "Boas Festas! — Grupo Samel", destinatarios: para,
      }) : null;
      try {
        await enviarComCopiaSemMarca(enviarSmtp, {
          fromNome: rem.nome, fromEmail: rem.email, replyTo: rem.resposta, para, cc,
          bcc: [rem.email], assunto: "Boas Festas! — Grupo Samel",
          html: HTML + (rastreio?.html ?? ""),
          texto: TEXTO,
          anexos: [], inline: [{ cid: "boasfestas", nome: "boas-festas.jpg", mime: "image/jpeg", conteudo: imagem }, ...(assinatura ? [assinatura] : [])],
        }, HTML, [rem.email, rem.resposta]);
        await db.from("boas_festas_envios").update({ status: "enviado", enviado_em: new Date().toISOString() }).eq("empresa_id", empresaId).eq("ano", ano);
        resultado.push({ ...item, situacao: "enviado" });
      } catch (e) {
        // Falha no envio: libera para tentar de novo na próxima execução.
        if (rastreio) await db.from("email_rastreamentos").delete().eq("id", rastreio.id);
        await db.from("boas_festas_envios").delete().eq("empresa_id", empresaId).eq("ano", ano).eq("status", "enviando");
        resultado.push({ ...item, situacao: "falhou", erro: String(e) });
      }
    }
    return json({ ok: true, hoje: hojeRef, simular, resultado });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
