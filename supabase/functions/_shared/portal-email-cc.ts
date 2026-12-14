// Shared by the editor and sender; never silently discard a mistyped recipient.
export function validarCopiaPortal(valor: string | null | undefined): string[] {
  const emails = (valor ?? "").split(/[,;\s]+/).filter(Boolean);
  const emailValido = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;
  if (emails.some(email => !emailValido.test(email))) throw new Error('Informe um e-mail válido em "Com cópia (Cc)".');
  return [...new Map(emails.map(email => [email.toLowerCase(), email.toLowerCase()])).values()];
}