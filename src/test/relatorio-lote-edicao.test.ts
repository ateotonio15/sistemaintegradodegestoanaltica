import { expect, it } from "vitest";
import { resolverEmailLote } from "../../supabase/functions/_shared/relatorio-lote-edicao";
const base = { assunto: "RELATORIOS PARA CONFERENCIA EMPRESA 100 - ALFA", texto: "Prezados!\n\nRelatório para conferência." };
it("preserva o padrão quando não há edição", () => {
  expect(resolverEmailLote(base, {})).toMatchObject({ ...base, erro: null, editado: false });
});
it("aplica texto e despedida só para o envio, sem alterar a base", () => {
  const copia = { ...base };
  expect(resolverEmailLote(base, { assuntoEditado: "Conferência Alfa", corpoEditado: "Prezados, por favor confiram os relatórios.", fechamentoEditado: "Obrigada!" })).toMatchObject({ assunto: "Conferência Alfa", texto: "Prezados, por favor confiram os relatórios.", fechamento: "Obrigada!", editado: true, erro: null });
  expect(base).toEqual(copia);
});
it("despedida vazia remove o fechamento", () => {
  expect(resolverEmailLote(base, { fechamentoEditado: "" }).fechamento).toBe("");
});
it.each([{ assuntoEditado: "" }, { assuntoEditado: "Assunto\r\nBcc: fora@exemplo.com" }, { corpoEditado: "curto" }, { corpoEditado: "Mensagem {{empresa}} sem preenchimento" }, { corpoEditado: "Mensagem com <script>alert(1)</script>" }, { corpoEditado: "Confira em https://fora.example.com" }])("bloqueia edição inválida %j", edicao => {
  expect(resolverEmailLote(base, edicao).erro).toBeTruthy();
});