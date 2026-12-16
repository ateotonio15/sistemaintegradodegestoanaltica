import { describe, expect, it } from "vitest";
import { anexoEnviavelPortal, decodificarAnexosEnvioPortal, decodificarAnexosPortal, validarArquivosPortal } from "../../supabase/functions/_shared/portal-email-anexos";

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

describe("formatos permitidos no envio do Portal", () => {
  for (const [nome, bytes, mime] of [
    ["manual.pdf", [0x25,0x50,0x44,0x46,0x2d,0x31], "application/pdf"],
    ["imagem.png", [0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a], "image/png"],
    ["imagem.jpg", [0xff,0xd8,0xff,0xe0], "image/jpeg"],
    ["imagem.jpeg", [0xff,0xd8,0xff,0xe0], "image/jpeg"],
  ] as const) {
    it(`envia ${nome} preservando bytes`, () => {
      const [arquivo] = decodificarAnexosEnvioPortal([{ nome, base64: btoa(String.fromCharCode(...bytes)) }]);
      expect(arquivo.mime).toBe(mime);
      expect([...arquivo.conteudo]).toEqual(bytes);
    });
  }
  for (const extensao of ["doc", "docx", "xls", "xlsx", "txt"]) {
    it(`não envia ${extensao}, sem retirar o arquivo da consulta`, () => {
      const arquivo = { nome: `layout.${extensao}`, base64: btoa("arquivo") };
      expect(decodificarAnexosPortal([arquivo])).toHaveLength(1);
      expect(() => decodificarAnexosEnvioPortal([arquivo])).toThrow("somente anexos PDF, PNG e JPG");
    });
  }
  it("não aceita executável renomeado como PDF", () => {
    expect(() => decodificarAnexosEnvioPortal([{ nome: "falso.pdf", base64: btoa("MZ executável") }])).toThrow("somente anexos");
  });
  it("limita também o envio a dez arquivos e 10 MB", () => {
    const pdf = { nome: "a.pdf", base64: btoa("%PDF-1") };
    expect(() => decodificarAnexosEnvioPortal(Array(11).fill(pdf))).toThrow("no máximo 10 anexos");
    expect(() => decodificarAnexosEnvioPortal([{ ...pdf, base64: btoa("%PDF-" + "a".repeat(10 * 1024 * 1024)) }])).toThrow("no máximo 10 MB");
  });
  it("a tela reconhece antes do envio os formatos que o servidor recusa", () => {
    expect(["Manual.pdf", "foto.PNG", "tela.jpg", "tela.jpeg"].every(anexoEnviavelPortal)).toBe(true);
    expect(["LAYOU INCLUSÃO PORTAL.xlsx", "carta.docx", "nota.txt", "semextensao"].some(anexoEnviavelPortal)).toBe(false);
  });
});
