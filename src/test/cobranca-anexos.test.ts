import { describe, expect, it } from "vitest";
import { tipoAnexoCobranca } from "@/lib/cobranca-anexos";

describe("formatos dos anexos de cobrança", () => {
  it("aceita Excel XLSX e identifica seu tipo mesmo sem MIME do navegador", () => {
    expect(tipoAnexoCobranca("cobranca.XLSX")).toBe("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  });
  it("aceita Excel XLS", () => {
    expect(tipoAnexoCobranca("cobranca.xls")).toBe("application/vnd.ms-excel");
  });
  it("preserva o envio de PDF", () => {
    expect(tipoAnexoCobranca("cobranca.pdf")).toBe("application/pdf");
  });
  it("rejeita outros formatos", () => {
    expect(tipoAnexoCobranca("cobranca.exe")).toBeNull();
    expect(tipoAnexoCobranca("cobranca.pdf.exe")).toBeNull();
  });
});