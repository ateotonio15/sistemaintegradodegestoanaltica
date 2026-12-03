import { describe, it, expect } from "vitest";
import { montarRelacaoNominal, mascararCpf, nomeProprio, valoresImplausiveis, OPCOES_PADRAO } from "@/modules/saude-empresas/lib/relacao-nominal";

const t = (nome: string, pas: number | null, pad: number | null, gli: number | null, jejum = false) =>
  ({ nome, cpf: "12366431299", pas_mmhg: pas, pad_mmhg: pad, glicemia_mg_dl: gli, jejum });

const base = [
  t("ZÉLIA DA SILVA", 116, 75, 100),         // esperado
  t("ANA DOS SANTOS", 133, 89, 102),          // atenção (PA elevada)
  t("BRUNO COSTA", 155, 101, 96),             // prioridade (estágio 2)
  t("CARLA LIMA", 120, 80, 130, true),        // prioridade (diabetes em jejum)
  t("DANIEL MELO", 120, 80, 110, true),       // atenção (pré-diabetes)
  t("EVA ROCHA", 127, 80, null),              // esperado (glicemia não realizada)
];

describe("relação nominal da apresentação", () => {
  it("agrupa prioridade clínica → atenção → dentro do esperado, em ordem alfabética", () => {
    const p = montarRelacaoNominal(base, OPCOES_PADRAO);
    expect(p.map((x) => x.grupo)).toEqual(["prioridade", "atencao", "esperado"]);
    expect(p[0].linhas.map((l) => l.nome)).toEqual(["Bruno Costa", "Carla Lima"]);
    expect(p[1].linhas.map((l) => l.nome)).toEqual(["Ana dos Santos", "Daniel Melo"]);
    expect(p[2].linhas.map((l) => l.nome)).toEqual(["Eva Rocha", "Zélia da Silva"]);
  });
  it("pagina no máximo 10 linhas por slide, marcando a continuação", () => {
    const muitos = Array.from({ length: 23 }, (_, i) => t(`PESSOA ${String(i).padStart(2, "0")}`, 116, 75, 100));
    const p = montarRelacaoNominal(muitos, OPCOES_PADRAO);
    expect(p.map((x) => x.linhas.length)).toEqual([10, 10, 3]);
    expect(p.map((x) => x.continuacao)).toEqual([false, true, true]);
  });
  it("'somente encaminhados' deixa de fora quem está dentro do esperado", () => {
    const p = montarRelacaoNominal(base, { ...OPCOES_PADRAO, somenteEncaminhados: true });
    expect(p.flatMap((x) => x.linhas).length).toBe(4);
  });
  it("Situação traz a observação de necessidade de acompanhamento, nunca 'Encaminhado'", () => {
    const linhas = montarRelacaoNominal(base, OPCOES_PADRAO).flatMap((x) => x.linhas);
    expect(linhas.find((l) => l.nome === "Ana dos Santos")!.situacao).toBe("Necessidade de acompanhamento");
    expect(linhas.find((l) => l.nome === "Zélia da Silva")!.situacao).toBe("Dentro do esperado");
    expect(linhas.map((l) => l.situacao as string)).not.toContain("Encaminhado");
  });
  it("desmarcar a relação nominal não gera nenhum slide", () => {
    expect(montarRelacaoNominal(base, { ...OPCOES_PADRAO, incluirRelacao: false })).toEqual([]);
  });
  it("CPF só aparece mascarado e somente quando pedido", () => {
    expect(mascararCpf("123.664.312-99")).toBe("***.664.312-**");
    expect(montarRelacaoNominal(base, OPCOES_PADRAO)[0].linhas[0].cpf).toBeNull();
    expect(montarRelacaoNominal(base, { ...OPCOES_PADRAO, cpfMascarado: true })[0].linhas[0].cpf).toBe("***.664.312-**");
  });
  it("nome em formato Nome Próprio", () => {
    expect(nomeProprio("ADRIANA COELHO DOS SANTOS")).toBe("Adriana Coelho dos Santos");
  });
  it("alerta glicemia abaixo de 40 ou acima de 600 e PAS fora de 70–260", () => {
    expect(valoresImplausiveis({ glicemia: 11 })).toHaveLength(1);
    expect(valoresImplausiveis({ glicemia: 111, pas: 120, pad: 80 })).toHaveLength(0);
    expect(valoresImplausiveis({ pas: 270 })).toHaveLength(1);
    expect(valoresImplausiveis({ pas: 65 })).toHaveLength(1);
  });
});
