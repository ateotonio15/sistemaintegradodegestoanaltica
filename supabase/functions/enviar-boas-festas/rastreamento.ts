import { montarLinhaRastreio, urlPixelRastreio } from "../_shared/email-rastreamento.ts";

// A marca nunca bloqueia um cartão e nunca é criada para envios antigos.
export async function prepararRastreioBoasFestas(db: any, url: string, dados: Parameters<typeof montarLinhaRastreio>[0]) {
  try {
    const { data, error } = await db.from("email_rastreamentos").insert(montarLinhaRastreio(dados)).select("id").single();
    if (error || !data?.id) return null;
    return { id: String(data.id), html: `<img src="${urlPixelRastreio(url, data.id)}" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0" />` };
  } catch { return null; }
}