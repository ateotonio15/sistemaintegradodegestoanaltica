import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { assinar, canonicalPath, sha256hex, verificar } from "../_shared/robo-faturamento.ts";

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
