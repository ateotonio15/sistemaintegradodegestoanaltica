type AtendimentoNovidade = {
  id: string;
  status: "aberto" | "em_andamento" | "resolvido";
};

type MensagemNovidade = {
  atendimento_id: string;
  autor_tipo: "staff" | "empresa";
  lida_em: string | null;
};

/** Conta cada conversa uma vez, somente quando é nova ou tem mensagem da empresa não lida. */
export function contarConversasComNovidade(
  atendimentos: AtendimentoNovidade[],
  mensagens: MensagemNovidade[],
) {
  const ids = new Set(
    atendimentos.filter((a) => a.status === "aberto").map((a) => a.id),
  );

  mensagens.forEach((m) => {
    if (m.autor_tipo === "empresa" && !m.lida_em) ids.add(m.atendimento_id);
  });

  return ids.size;
}

/** Agrupa as respostas do Cadastro ainda não lidas pela empresa. */
export function agruparRespostasNaoLidas(mensagens: MensagemNovidade[]) {
  const porConversa: Record<string, number> = {};
  mensagens.forEach((m) => {
    if (m.autor_tipo !== "staff" || m.lida_em) return;
    porConversa[m.atendimento_id] = (porConversa[m.atendimento_id] ?? 0) + 1;
  });
  return porConversa;
}
