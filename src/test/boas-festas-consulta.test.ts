import { describe, expect, it, vi } from "vitest";
import { rotuloAberturaBoasFestas } from "@/lib/boas-festas-consulta";
import { prepararRastreioBoasFestas } from "../../supabase/functions/enviar-boas-festas/rastreamento";

describe("Boas Festas: abertura sem inventar leitura", () => {
  it("distingue envio antigo sem rastreamento de mensagem sem abertura registrada", () => {
    expect(rotuloAberturaBoasFestas("sem_rastreamento")).toBe("Enviado sem rastreamento");
    expect(rotuloAberturaBoasFestas("sem_registro")).toBe("Sem abertura registrada");
  });
  it("não apresenta abertura automática como leitura humana", () => {
    expect(rotuloAberturaBoasFestas("suspeita")).toBe("Possível abertura automática");
    expect(rotuloAberturaBoasFestas("registrada")).toBe("Abertura registrada");
  });
  it("vincula a marca exclusivamente ao envio reservado de Boas Festas", async () => {
    const insert = vi.fn().mockReturnValue({ select: () => ({ single: async () => ({ data: { id: "token" }, error: null }) }) });
    const from = vi.fn().mockReturnValue({ insert });
    const resultado = await prepararRastreioBoasFestas({ from }, "https://example.com", { envioId: "reserva", empresaId: "empresa", destinatarios: ["RH@EMPRESA.COM"] });
    expect(from).toHaveBeenCalledWith("email_rastreamentos");
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ envio_id: "reserva", empresa_id: "empresa", movimentacao_id: null, destinatarios: "rh@empresa.com" }));
    expect(resultado?.html).toContain("https://example.com/functions/v1/rastrear-email?t=token");
  });
  it("falha de rastreamento não impede o cartão", async () => {
    const from = vi.fn(() => { throw new Error("indisponível"); });
    expect(await prepararRastreioBoasFestas({ from }, "https://example.com", { envioId: "reserva", destinatarios: ["rh@empresa.com"] })).toBeNull();
  });
});