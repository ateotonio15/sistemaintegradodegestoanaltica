import { describe, expect, it } from "vitest";
import { decodificarAnexosPortal, validarArquivosPortal } from "../../supabase/functions/_shared/portal-email-anexos";

describe("anexos adicionais do Portal", () => {
  it("preserva bytes e formato dos arquivos adicionais", () => {
    const arquivos = decodificarAnexosPortal([{ nome: "Comunicado.pdf", base64: btoa("PDF de teste") }, { nome: "Lista.xlsx", base64: btoa("Excel de teste") }]);
    expect(new TextDecoder().decode(arquivos[0].conteudo)).toBe("PDF de teste");
    expect(arquivos[1].mime).toBe("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  });
  it("aceita envios anteriores sem anexos extras", () => expect(decodificarAnexosPortal([])).toEqual([]));
  it("recusa executáveis", () => expect(() => decodificarAnexosPortal([{ nome: "programa.exe", base64: "YQ==" }])).toThrow("Formato não permitido"));
  it("recusa conteúdo inválido", () => expect(() => decodificarAnexosPortal([{ nome: "a.pdf", base64: "%%%" }])).toThrow("Conteúdo de anexo inválido"));
  it("recusa arquivo vazio", () => expect(() => decodificarAnexosPortal([{ nome: "a.pdf", base64: "" }])).toThrow("Arquivo vazio"));
  it("recusa injeção no nome", () => expect(() => decodificarAnexosPortal([{ nome: "a\r\n.pdf", base64: "YQ==" }])).toThrow("Nome de arquivo inválido"));
  it("limita a dez anexos extras", () => expect(() => decodificarAnexosPortal(Array.from({ length: 11 }, () => ({ nome: "a.pdf", base64: "YQ==" })))).toThrow("no máximo 10 anexos"));
  it("limita o tamanho total a 10 MB", () => {
    expect(() => validarArquivosPortal([{ nome: "a.pdf", tamanho: 6 * 1024 * 1024 }, { nome: "b.pdf", tamanho: 5 * 1024 * 1024 }])).toThrow("no máximo 10 MB");
    expect(() => validarArquivosPortal([{ nome: "a.pdf", tamanho: 10 * 1024 * 1024 }])).not.toThrow();
  });
});