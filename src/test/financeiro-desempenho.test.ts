import { afterEach, expect, it } from "vitest";
import {
  CHAVE_REVERSAO_FINANCEIRO, FINANCEIRO_LIMIAR_VIRTUALIZACAO,
  deveVirtualizarFinanceiro, devePausarAnimacoesFinanceiro, montarItensFinanceiro,
} from "@/lib/financeiro-desempenho";

afterEach(() => localStorage.removeItem(CHAVE_REVERSAO_FINANCEIRO));

const linhas = Array.from({ length: 352 }, (_, i) => ({ id: `m${i}`, rowKey: i === 5 ? "m5|pag" : undefined }));

it("keeps every record as an item, inserting the expanded analysis right after its row", () => {
  const itens = montarItensFinanceiro(linhas, "m5|pag");
  expect(itens).toHaveLength(353);
  expect(itens[5]).toMatchObject({ tipo: "linha", chave: "m5|pag" });
  expect(itens[6]).toMatchObject({ tipo: "analise", chave: "m5|pag::analise" });
  expect(itens.filter((i) => i.tipo === "linha")).toHaveLength(352);
});

it("virtualizes only long lists", () => {
  expect(deveVirtualizarFinanceiro(FINANCEIRO_LIMIAR_VIRTUALIZACAO)).toBe(false);
  expect(deveVirtualizarFinanceiro(352)).toBe(true);
});

it("rollback switch disables both optimizations in this browser", () => {
  localStorage.setItem(CHAVE_REVERSAO_FINANCEIRO, "off");
  expect(deveVirtualizarFinanceiro(352)).toBe(false);
  expect(devePausarAnimacoesFinanceiro()).toBe(false);
});
