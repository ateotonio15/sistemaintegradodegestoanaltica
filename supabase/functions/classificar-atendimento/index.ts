import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return json({ error: "Não autorizado" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const token = authHeader.replace("Bearer ", "").trim();
    const { data: claimsData, error: claimsError } =
      await userClient.auth.getClaims(token);
    const userId = claimsData?.claims?.sub;
    if (claimsError || !userId) return json({ error: "Não autorizado" }, 401);

    const { mensagem, empresa_id } = await req.json();
    if (!mensagem || typeof mensagem !== "string" || !mensagem.trim()) {
      return json({ error: "Mensagem obrigatória" }, 400);
    }

    // Resolve empresa: usa a informada (validando acesso via RLS) ou o vínculo direto.
    let empresaId: string | null = null;
    if (typeof empresa_id === "string" && empresa_id) {
      const { data: emp } = await userClient
        .from("empresas")
        .select("id")
        .eq("id", empresa_id)
        .maybeSingle();
      if (emp?.id) empresaId = emp.id;
    }
    if (!empresaId) {
      const { data: vinculo, error: vErr } = await userClient
        .from("empresa_usuarios")
        .select("empresa_id")
        .eq("user_id", userId)
        .limit(1)
        .maybeSingle();
      if (vErr) throw vErr;
      empresaId = (vinculo?.empresa_id as string) ?? null;
    }
    if (!empresaId) {
      return json({ error: "Usuário sem empresa vinculada" }, 403);
    }

    const resumo = mensagem.trim().slice(0, 140);

    // Toda conversa é registrada exclusivamente no Cadastro. O trigger do banco
    // também protege essa regra para registros criados por outros caminhos.
    const { data: novoAtd, error: insErr } = await userClient
      .from("atendimentos")
      .insert({
        empresa_id: empresaId,
        mensagem_original: mensagem.trim(),
        resumo,
        setor_destino: "cadastro",
        setor_original: "cadastro",
        status: "aberto",
      })
      .select("id, setor_destino, resumo, criado_em")
      .single();
    if (insErr) throw insErr;

    const resposta = `Sua solicitação foi encaminhada para o setor de **Cadastro**. Já registramos o pedido e nossa equipe vai retornar em breve.\n\n*Resumo:* ${resumo}`;

    return json({
      atendimento_id: novoAtd.id,
      setor_destino: "cadastro",
      resumo,
      resposta,
    });
  } catch (err) {
    const message = String((err as Error)?.message || "Erro inesperado");
    return json({ error: message }, 400);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
