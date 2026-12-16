export const MAX_ANEXOS_PORTAL = 10;
export const MAX_BYTES_ANEXOS_PORTAL = 10 * 1024 * 1024;
export const TIPOS_ANEXOS_PORTAL: Record<string, string> = {
  pdf: "application/pdf", doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", txt: "text/plain",
};
export type AnexoPortal = { nome: string; base64: string };
export function validarArquivosPortal(arquivos: { nome: string; tamanho: number }[]): void {
  if (arquivos.length > MAX_ANEXOS_PORTAL) throw new Error("Selecione no máximo 10 anexos adicionais.");
  let total = 0;
  for (const arquivo of arquivos) {
    if (!arquivo.nome || arquivo.nome.length > 180 || /[\x00-\x1f\x7f/\\]/.test(arquivo.nome)) throw new Error("Nome de arquivo inválido.");
    const extensao = arquivo.nome.split(".").pop()?.toLowerCase() ?? "";
    if (!TIPOS_ANEXOS_PORTAL[extensao]) throw new Error(`Formato não permitido: ${arquivo.nome}`);
    if (!Number.isSafeInteger(arquivo.tamanho) || arquivo.tamanho <= 0) throw new Error(`Arquivo vazio ou inválido: ${arquivo.nome}`);
    total += arquivo.tamanho;
  }
  if (total > MAX_BYTES_ANEXOS_PORTAL) throw new Error("Os anexos adicionais devem somar no máximo 10 MB.");
}
export function decodificarAnexosPortal(anexos: AnexoPortal[]) {
  if (anexos.length > MAX_ANEXOS_PORTAL) throw new Error("Selecione no máximo 10 anexos adicionais.");
  let total = 0;
  const arquivos = anexos.map(a => {
    if (a.base64.length > Math.ceil(MAX_BYTES_ANEXOS_PORTAL / 3) * 4) throw new Error("Os anexos adicionais devem somar no máximo 10 MB.");
    if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(a.base64)) throw new Error("Conteúdo de anexo inválido.");
    const binario = atob(a.base64);
    total += binario.length;
    if (total > MAX_BYTES_ANEXOS_PORTAL) throw new Error("Os anexos adicionais devem somar no máximo 10 MB.");
    return { nome: a.nome, mime: TIPOS_ANEXOS_PORTAL[a.nome.split(".").pop()?.toLowerCase() ?? ""], conteudo: Uint8Array.from(binario, c => c.charCodeAt(0)) };
  });
  validarArquivosPortal(arquivos.map(a => ({ nome: a.nome, tamanho: a.conteudo.length })));
  return arquivos;
}

/** Formatos que o envio aceita; a tela usa a mesma lista para avisar antes de enviar. */
export const EXTENSOES_ENVIO_PORTAL = ["pdf", "png", "jpg", "jpeg", "xlsx", "xls"];
export const anexoEnviavelPortal = (nome: string): boolean =>
  EXTENSOES_ENVIO_PORTAL.includes(nome.split(".").pop()?.toLowerCase() ?? "");

/** Restrição do envio; a consulta dos arquivos já armazenados permanece inalterada. */
export function decodificarAnexosEnvioPortal(anexos: AnexoPortal[]) {
  const arquivos = decodificarAnexosPortal(anexos);
  for (const arquivo of arquivos) {
    const bytes = arquivo.conteudo;
    const assinatura = (esperada: number[]) => esperada.every((b, i) => bytes[i] === b);
    const valido = arquivo.mime === "application/pdf" ? assinatura([0x25, 0x50, 0x44, 0x46, 0x2d])
      : arquivo.mime === "image/png" ? assinatura([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
      : arquivo.mime === "image/jpeg" ? assinatura([0xff, 0xd8, 0xff])
      // .xlsx é um pacote zip; .xls é o formato binário antigo do Office. Planilhas com macro (.xlsm) seguem recusadas pela extensão.
      : arquivo.mime === TIPOS_ANEXOS_PORTAL.xlsx ? assinatura([0x50, 0x4b, 0x03, 0x04])
      : arquivo.mime === TIPOS_ANEXOS_PORTAL.xls ? assinatura([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]) : false;
    if (!valido) throw new Error("O envio aceita somente anexos PDF, Excel, PNG e JPG válidos, somando até 10 MB.");
  }
  return arquivos;
}