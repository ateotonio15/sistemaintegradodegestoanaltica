// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import asset from "../../supabase/functions/enviar-boas-festas/assinatura-email.png.asset.json";
import { carregarAssinaturaBoasFestas } from "../../supabase/functions/enviar-boas-festas/assinatura";

afterEach(() => vi.unstubAllGlobals());

describe("assinatura incorporada de Boas Festas", () => {
  it("preserva os bytes originais na imagem incorporada", async () => {
    const bytes = new Uint8Array(asset.size);
    bytes[0] = 137;
    bytes[1] = 80;
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(bytes)));
    const assinatura = await carregarAssinaturaBoasFestas();
    expect(assinatura.conteudo).toEqual(bytes);
    expect(assinatura.mime).toBe("image/png");
  });

  it("interrompe o preparo quando a assinatura não está disponível", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 404 })));
    await expect(carregarAssinaturaBoasFestas()).rejects.toThrow("Não foi possível carregar");
  });

  it("recusa uma resposta que não contém a imagem original", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("pagina de erro")));
    await expect(carregarAssinaturaBoasFestas()).rejects.toThrow("Imagem da assinatura");
  });
});