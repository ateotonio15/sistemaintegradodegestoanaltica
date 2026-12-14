import { describe, expect, it } from "vitest";
import { agruparRespostasNaoLidas, contarConversasComNovidade } from "@/lib/atendimento-notificacoes";

const andamento = { id: "a", status: "em_andamento" } as const;

describe("aviso de novidades da Fila de Atendimento", () => {
  it("não mostra número para conversa em andamento sem mensagem nova", () => {
    expect(contarConversasComNovidade([andamento], [])).toBe(0);
  });

  it("não mostra número depois que a mensagem da empresa foi lida", () => {
    expect(contarConversasComNovidade([andamento], [
      { atendimento_id: "a", autor_tipo: "empresa", lida_em: "2026-12-14T20:00:00Z" },
    ])).toBe(0);
  });

  it("conta conversa em andamento com mensagem da empresa não lida", () => {
    expect(contarConversasComNovidade([andamento], [
      { atendimento_id: "a", autor_tipo: "empresa", lida_em: null },
    ])).toBe(1);
  });

  it("conta conversa nova e não repete várias mensagens não lidas da mesma conversa", () => {
    expect(contarConversasComNovidade([
      andamento,
      { id: "b", status: "aberto" },
    ], [
      { atendimento_id: "a", autor_tipo: "empresa", lida_em: null },
      { atendimento_id: "a", autor_tipo: "empresa", lida_em: null },
      { atendimento_id: "a", autor_tipo: "staff", lida_em: null },
    ])).toBe(2);
  });
});

describe("aviso de resposta para a empresa", () => {
  it("conta somente respostas do Cadastro ainda não lidas", () => {
    expect(agruparRespostasNaoLidas([
      { atendimento_id: "a", autor_tipo: "staff", lida_em: null },
      { atendimento_id: "a", autor_tipo: "staff", lida_em: "2026-12-14T20:00:00Z" },
      { atendimento_id: "a", autor_tipo: "empresa", lida_em: null },
      { atendimento_id: "b", autor_tipo: "staff", lida_em: null },
    ])).toEqual({ a: 1, b: 1 });
  });

  it("retira o aviso depois que todas as respostas foram lidas", () => {
    expect(agruparRespostasNaoLidas([
      { atendimento_id: "a", autor_tipo: "staff", lida_em: "2026-12-14T20:00:00Z" },
    ])).toEqual({});
  });
});
