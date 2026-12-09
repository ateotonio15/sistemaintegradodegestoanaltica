import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { assinar, canonicalPath, sha256hex, validarConfigFinanceiraRobo, verificar } from "../_shared/robo-faturamento.ts";

const S = "segredo-de-teste";
Deno.test("caminho canônico", () => {
  assertEquals(canonicalPath("/functions/v1/robo-anexar-faturamento", "", "robo-anexar-faturamento"), "/robo-anexar-faturamento");
  assertEquals(canonicalPath("/robo-listar-anexos-faturamento", "?a=1", "robo-listar-anexos-faturamento"), "/robo-listar-anexos-faturamento?a=1");
});
Deno.test("aceita assinatura correta e rejeita fora da janela", async () => {
  const h = await sha256hex("abc");
  const sig = await assinar(S, "1000000", "POST", "/robo-anexar-faturamento", h);
  const base = { secret: S, client: "robo-faturamento", timestamp: "1000000", signature: sig, method: "POST", path: "/robo-anexar-faturamento", bodySha256: h };
  assertEquals((await verificar({ ...base, agoraSeg: 1000299 })).ok, true);
  assertEquals((await verificar({ ...base, agoraSeg: 1000301 })).ok, false);
  assertEquals((await verificar({ ...base, bodySha256: await sha256hex("x"), agoraSeg: 1000000 })).ok, false);
  assertEquals((await verificar({ ...base, client: "portal-financeiro", agoraSeg: 1000000 })).ok, false);
});

Deno.test("validação financeira replica os quatro faltantes da tela", () => {
  assertEquals(validarConfigFinanceiraRobo({
    data_emissao_fatura: null,
    data_vencimento_fatura: null,
    config_financeira_confirmada: false,
  }), {
    ok: false,
    faltantes: ["Data de emissão", "Data vencimento", "Forma de pagamento", "Exige PO/PC?"],
  });
  assertEquals(validarConfigFinanceiraRobo({
    data_emissao_fatura: 25,
    data_vencimento_fatura: 5,
    config_financeira_confirmada: true,
  }), { ok: true, faltantes: [] });
});
