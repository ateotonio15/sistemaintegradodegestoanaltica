import { describe, it, expect } from "vitest";
import { enviarComCopiaSemMarca, type MensagemComCopia } from "../../supabase/functions/_shared/copia-sem-marca.ts";

describe("abertura do próprio remetente", () => {
  it("a cópia de quem envia sai sem a marca; a empresa recebe com a marca", async () => {
    const enviadas: MensagemComCopia[] = [];
    await enviarComCopiaSemMarca(
      async m => { enviadas.push(m); },
      { para: ["rh@empresa.com"], cc: ["Junior@samel.com.br"], bcc: ["cadastro@samel.com.br"], html: "texto<marca>" },
      "texto",
      ["cadastro@samel.com.br", "junior@samel.com.br"],
    );
    expect(enviadas.map(m => [m.envelope, m.html])).toEqual([
      [["rh@empresa.com"], "texto<marca>"],
      [["Junior@samel.com.br", "cadastro@samel.com.br"], "texto"],
    ]);
    expect(enviadas[0].messageId).toBe(enviadas[1].messageId);
  });
});
