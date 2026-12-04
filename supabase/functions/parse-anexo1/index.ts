import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { GatewayError, streamChatCompletion } from 'npm:@lovable.dev/ai-gateway@0.1.21';
import type {} from '../_shared/ai-gateway/models.d.ts';

const SYSTEM_PROMPT = `Você extrai dados de um documento "Anexo I — Plano Coletivo Empresarial" e retorna APENAS um JSON válido (sem markdown, sem comentários) com este formato exato:

{
  "nome": string | null,
  "cnpj": string | null,
  "telefone": string | null,
  "email": string | null,
  "responsavel": string | null,
  "vidas": number | null,
  "data_implantacao": string | null,
  "dia_vencimento": number | null,
  "valor_enfermaria_reais": number | null,
  "valor_apartamento_reais": number | null,
  "faixas_etarias": {
    "enfermaria": [{ "ini": number, "fim": number, "centavos": number }],
    "apartamento": [{ "ini": number, "fim": number, "centavos": number }]
  } | null
}

Regras:
- Se um campo não existir ou estiver ilegível, retorne null.
- Datas em pt-BR (DD/MM/YYYY) devem ser convertidas para ISO (YYYY-MM-DD).
- Valores monetários diretos: aceite "R$ 275,00" ou "R$: 250,00" e devolva número em reais com ponto decimal.
- Os campos valor_enfermaria_reais e valor_apartamento_reais vêm SOMENTE dos valores escritos nas seções "Planos Enfermaria" e "Planos Apartamento". Nunca copie valores da tabela de adesão para esses campos.
- Quando esses dois campos diretos estiverem vazios, procure no texto e nas imagens a "TABELA DE ADESÃO" com as colunas Faixa Etária, Enfermaria e Apartamento. Transcreva todas as linhas legíveis em faixas_etarias, sem calcular média e sem inventar valores.
- Use exatamente estas faixas: 0-18, 19-23, 24-28, 29-33, 34-38, 39-43, 44-48, 49-53, 54-58 e 59-999. A faixa "59 ou +" usa ini=59 e fim=999.
- Em faixas_etarias, cada valor monetário deve ser convertido para centavos: R$ 220,83 = 22083 e R$ 1.107,95 = 110795.
- Se a tabela não existir ou estiver ilegível, faixas_etarias deve ser null.
- Retorne SOMENTE o JSON, nada antes ou depois.`;

function respostaErro(error: string, status: number) {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) return respostaErro('Não autorizado', 401);

    const userClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const token = authHeader.replace('Bearer ', '');
    const { data: claimsData, error: claimsErr } = await userClient.auth.getClaims(token);
    if (claimsErr || !claimsData?.claims?.sub) return respostaErro('Não autorizado', 401);
    const userId = claimsData.claims.sub as string;

    const { data: roles, error: rolesErr } = await userClient
      .from('user_roles').select('role').eq('user_id', userId);
    if (rolesErr) return respostaErro('Falha ao validar permissão', 403);
    const roleSet = new Set((roles ?? []).map((r: any) => r.role));
    const allowed = ['admin', 'comum', 'vendas', 'diretora', 'financeiro'];
    if (!allowed.some((r) => roleSet.has(r))) return respostaErro('Permissão negada', 403);

    const body = await req.json().catch(() => null) as { text?: string; images?: string[] } | null;
    const text = body?.text?.toString().trim() ?? '';
    const images = Array.isArray(body?.images) ? body.images.slice(0, 3) : [];
    if (!text && images.length === 0) return respostaErro('Texto do anexo vazio', 400);
    if (images.some((imagem) =>
      typeof imagem !== 'string'
      || imagem.length > 3_000_000
      || !/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(imagem))) {
      return respostaErro('Imagem do anexo inválida', 400);
    }

    const conteudo = images.length > 0
      ? [
          { type: 'text' as const, text: `${text.slice(0, 20000)}\n\nLeia também as imagens anexadas, especialmente a TABELA DE ADESÃO.` },
          ...images.map((url) => ({ type: 'image_url' as const, image_url: { url, detail: 'high' as const } })),
        ]
      : text.slice(0, 20000);

    const stream = await streamChatCompletion({
      model: 'google/gemini-3.8-flash',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: conteudo },
      ],
      response_format: { type: 'json_object' },
    });

    let content = '';
    for await (const event of stream) {
      if (!('choices' in event)) continue;
      for (const choice of event.choices) content += choice.delta.content ?? '';
    }

    let data: any;
    try {
      data = JSON.parse(content);
    } catch {
      const match = String(content).match(/\{[\s\S]*\}/);
      data = match ? JSON.parse(match[0]) : {};
    }

    return new Response(JSON.stringify({ data }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error('parse-anexo1 error', e);
    if (e instanceof GatewayError) {
      const status = e.httpStatus === 402 || e.httpStatus === 429 ? e.httpStatus : 502;
      return respostaErro(e.message || 'Falha na leitura do documento', status);
    }
    return respostaErro((e as Error).message, 500);
  }
});
