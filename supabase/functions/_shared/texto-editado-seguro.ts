// "Editar envio": o texto digitado só pode levar a endereços da Samel ou a links
// que já estavam no modelo aprovado. Assim ninguém envia às empresas um link de fora.
const DOMINIO_OFICIAL = /(^|\.)samel\.com\.br$/i;
const LINK = /(?:https?:\/\/|www\.)[^\s<>()\[\]"']+/gi;
const HTML = /<\s*\/?\s*[a-z][^>]*>/i;

const hostDe = (link: string): string => {
  try { return new URL(/^https?:\/\//i.test(link) ? link : `https://${link}`).hostname.toLowerCase(); }
  catch { return ""; }
};
const linksDe = (texto: string) => (texto ?? "").match(LINK) ?? [];
const normalizar = (link: string) => link.replace(/[.,;:!?]+$/, "").toLowerCase();

/** Devolve a mensagem de bloqueio ou null quando o texto editado pode ser enviado. */
export function validarTextoEditado(editados: (string | null | undefined)[], aprovados: (string | null | undefined)[]): string | null {
  const permitidos = new Set(aprovados.flatMap(t => linksDe(t ?? "")).map(normalizar));
  for (const texto of editados) {
    if (!texto) continue;
    if (HTML.test(texto)) return "O texto editado não pode conter códigos HTML.";
    for (const bruto of linksDe(texto)) {
      const link = normalizar(bruto);
      if (permitidos.has(link)) continue;
      if (!DOMINIO_OFICIAL.test(hostDe(link))) return `O texto editado contém um link que não é da Samel nem do modelo: ${bruto}. Remova-o ou inclua-o no Modelo de E-mail.`;
    }
  }
  return null;
}
