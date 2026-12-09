import { describe, expect, it } from "vitest";
import { variaveisNaoReconhecidas, substituirVariaveis, corpoParaHtml, DADOS_DEMONSTRACAO, MODELO_ACESSO_PORTAL, CENARIO_PORTAL } from "./email-modelos";

describe("Modelos de E-mail", () => {
  it("avisa variável escrita errada", () => expect(variaveisNaoReconhecidas("Olá {{empresaa}} {{contrato}}")).toEqual(["{{empresaa}}"]));
  it("aceita {{justificativa_envio}}", () => expect(variaveisNaoReconhecidas("{{justificativa_envio}}")).toEqual([]));
  it("monta o assunto da prévia", () => expect(substituirVariaveis("Validação de vidas | {{empresa}} | {{competencia}}", DADOS_DEMONSTRACAO)).toBe("Validação de vidas | EMPRESA EXEMPLO LTDA | Novembro/2026"));
  it("não executa HTML digitado", () => expect(corpoParaHtml("<script>x</script>")).not.toContain("<script>"));
  it("resolve os dados do Portal exclusivamente com os dados fornecidos para a empresa", () => {
    const texto = substituirVariaveis("{{portal_url}} | {{portal_usuario}} | {{portal_senha_inicial}}", { portal_url: "https://portal.example.org", portal_usuario: "contrato222", portal_senha_inicial: "temporaria-teste" });
    expect(texto).toBe("https://portal.example.org | contrato222 | temporaria-teste");
  });
  it("mantém o modelo do Portal separado e inativo até preparação do envio", () => {
    expect(MODELO_ACESSO_PORTAL.cenario).toBe(CENARIO_PORTAL);
    expect(MODELO_ACESSO_PORTAL.status).toBe("inativo");
    expect(MODELO_ACESSO_PORTAL.anexos_esperados).toEqual(["Manual do Portal"]);
    expect(variaveisNaoReconhecidas(MODELO_ACESSO_PORTAL.assunto, MODELO_ACESSO_PORTAL.corpo)).toEqual([]);
  });
});
