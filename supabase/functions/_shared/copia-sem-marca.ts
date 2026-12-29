/**
 * Quem envia não pode aparecer como "visto": a cópia do próprio remetente sai
 * sem a marca de abertura, em uma entrega separada da que vai para a empresa.
 * Os cabeçalhos (Para/Cc) e o Message-ID são os mesmos nas duas.
 */
export type MensagemComCopia = {
  para: string[];
  cc?: string[];
  bcc?: string[];
  html: string;
  /** Quem de fato recebe; ausente = Para + Cc + Cco. */
  envelope?: string[];
  messageId?: string;
  fromEmail?: string;
};

const normalizar = (e: string | null | undefined) => String(e ?? "").trim().toLowerCase();

export function dividirEntregas<M extends MensagemComCopia>(
  mensagem: M,
  htmlSemMarca: string,
  enderecosProprios: (string | null | undefined)[],
): { marcada: M | null; propria: M | null } {
  if (mensagem.html === htmlSemMarca) return { marcada: mensagem, propria: null };
  const proprios = new Set(enderecosProprios.map(normalizar).filter(Boolean));
  const todos = [...new Set([...mensagem.para, ...(mensagem.cc ?? []), ...(mensagem.bcc ?? [])])];
  const doRemetente = todos.filter(e => proprios.has(normalizar(e)));
  const dosDemais = todos.filter(e => !proprios.has(normalizar(e)));
  return {
    marcada: dosDemais.length ? { ...mensagem, envelope: dosDemais } : null,
    propria: doRemetente.length ? { ...mensagem, envelope: doRemetente, html: htmlSemMarca } : null,
  };
}

export async function enviarComCopiaSemMarca<M extends MensagemComCopia>(
  enviar: (m: M) => Promise<void>,
  mensagem: M,
  htmlSemMarca: string,
  enderecosProprios: (string | null | undefined)[],
): Promise<void> {
  const id = `<${crypto.randomUUID()}@${mensagem.fromEmail?.split("@")[1] ?? "samel.com.br"}>`;
  const { marcada, propria } = dividirEntregas({ ...mensagem, messageId: mensagem.messageId ?? id }, htmlSemMarca, enderecosProprios);
  if (marcada) await enviar(marcada);
  if (!propria) return;
  if (!marcada) return await enviar(propria);
  // A empresa já recebeu: falha só na cópia não pode levar a um reenvio.
  try {
    await enviar(propria);
  } catch (e) {
    console.warn("E-mail enviado, mas a cópia do remetente não foi entregue:", e instanceof Error ? e.message : String(e));
  }
}
