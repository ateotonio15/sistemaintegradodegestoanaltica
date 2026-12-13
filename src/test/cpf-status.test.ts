import { describe, it, expect } from "vitest";
import { normalizarCpf, statusCpfLocal, mascararCpf } from "@/lib/cpf-status";

describe("status do CPF", () => {
  it("normaliza pontos, traços e espaços", () => {
    expect(normalizarCpf(" 012.345.678-90 ")).toBe("01234567890");
  });
  it("números todos iguais são inválidos", () => {
    for (const c of ["00000000000", "11111111111", "99999999999"]) expect(statusCpfLocal(c)).toBe("invalido");
  });
  it("quantidade errada de dígitos é inválida", () => {
    expect(statusCpfLocal("1234567890")).toBe("invalido");
  });
  it("dígito verificador errado é inválido e correto é válido localmente", () => {
    expect(statusCpfLocal("529.982.247-25")).toBe("valido_local");
    expect(statusCpfLocal("529.982.247-24")).toBe("invalido");
  });
  it("CPF vazio fica não analisado", () => {
    expect(statusCpfLocal("")).toBe("nao_analisado");
  });
  it("mascara mostrando só os 2 últimos dígitos", () => {
    expect(mascararCpf("52998224725")).toBe("***.***.***-25");
  });
});
