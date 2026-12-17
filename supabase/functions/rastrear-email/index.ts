import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

// GIF 1x1 transparente: a marca invisível que registra a abertura do e-mail.
const GIF_1X1 = Uint8Array.from(
  atob("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"),
  c => c.charCodeAt(0),
);

const IMAGEM = {
  status: 200,
  headers: {
    ...corsHeaders,
    "Content-Type": "image/gif",
    "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
    Pragma: "no-cache",
  },
};

const respostaImagem = () => new Response(GIF_1X1 as unknown as BodyInit, IMAGEM);

const TOKEN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const url = new URL(req.url);
  const token = url.searchParams.get("t") ?? "";
  const tipo = url.searchParams.get("a") === "c" ? "clique" : "abertura";
  // Token inválido ou ausente: responde como imagem, sem revelar nada.
  if (!TOKEN.test(token)) return respostaImagem();
  let link: string | null = null;
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data } = await admin.rpc("registrar_evento_email", {
      p_token: token,
      p_tipo: tipo,
      p_agente: req.headers.get("user-agent") ?? "",
    });
    link = typeof data === "string" && /^https:\/\//i.test(data) ? data : null;
  } catch {
    // Nunca expor o motivo: a marca sempre responde como imagem.
    link = null;
  }
  if (tipo === "clique" && link) {
    return new Response(null, { status: 302, headers: { ...corsHeaders, Location: link } });
  }
  return respostaImagem();
});
