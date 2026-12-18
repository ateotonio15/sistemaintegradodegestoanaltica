import { temVariavel } from "./email-modelo-render.ts";
import { validarTextoEditado } from "./texto-editado-seguro.ts";
import { resolverFechamentoEnvio } from "./relatorio-email-layout.ts";

export interface EdicaoEmailLote {
  assuntoEditado?: string;
  corpoEditado?: string;
  fechamentoEditado?: string;
}

/** Mesmas regras no editor e no servidor, sem modificar o modelo original. */
export function resolverEmailLote(base: { assunto: string; texto: string }, edicao: EdicaoEmailLote) {
  const assunto = (edicao.assuntoEditado ?? base.assunto).trim();
  const texto = (edicao.corpoEditado ?? base.texto).trim();
  const fechamento = resolverFechamentoEnvio({ ...edicao, texto });
  const editado = Object.values(edicao).some(v => v !== undefined);
  const erro = assunto.length < 3 || assunto.length > 300 || /[\r\n]/.test(assunto)
    ? "Informe um assunto de 3 a 300 caracteres, sem quebras de linha."
    : texto.length < 10 || texto.length > 20000 ? "Informe uma mensagem de 10 a 20.000 caracteres."
    : fechamento.length > 2000 ? "A despedida deve ter até 2.000 caracteres."
    : validarTextoEditado([edicao.assuntoEditado, edicao.corpoEditado, edicao.fechamentoEditado], [base.assunto, base.texto])
      ?? ([assunto, texto, fechamento].some(temVariavel) ? "O e-mail ainda contém códigos de variável." : null);
  return { assunto, texto, fechamento, editado, erro };
}