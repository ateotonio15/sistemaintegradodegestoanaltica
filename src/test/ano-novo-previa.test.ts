import { describe, it, expect, vi, afterEach } from "vitest";
import { USUARIO_PREVIA_ANO_NOVO, podeVerPreviaAnoNovo, temaAnoNovoParaUsuario, definirPreviaAnoNovo, lerPreviaAnoNovo } from "@/lib/ano-novo-previa";
const junior = USUARIO_PREVIA_ANO_NOVO;
const outro = "outro-usuario";
const antes = new Date(2026, 11, 23, 10);
afterEach(() => { vi.useFakeTimers(); vi.setSystemTime(antes); definirPreviaAnoNovo(junior, false); vi.useRealTimers(); });
describe("prévia pessoal de Ano Novo", () => {
  it("somente Junior vê o botão antes de 26/12", () => {
    expect(podeVerPreviaAnoNovo(junior, antes)).toBe(true);
    expect(podeVerPreviaAnoNovo(outro, antes)).toBe(false);
    expect(podeVerPreviaAnoNovo(undefined, antes)).toBe(false);
  });
  it("ligar antecipa só a apresentação do Junior", () => {
    expect(temaAnoNovoParaUsuario(junior, true, antes)).toBe(true);
    expect(temaAnoNovoParaUsuario(outro, true, antes)).toBe(false);
  });
  it("desligar retorna ao Natal antes do dia 26", () => {
    expect(temaAnoNovoParaUsuario(junior, false, antes)).toBe(false);
  });
  it("26/12 libera automaticamente para todos sem prévia", () => {
    const data = new Date(2026, 11, 26);
    expect(temaAnoNovoParaUsuario(outro, false, data)).toBe(true);
    expect(temaAnoNovoParaUsuario(junior, false, data)).toBe(true);
    expect(podeVerPreviaAnoNovo(junior, data)).toBe(false);
  });
  it("depois de 06/01 ninguém mantém uma prévia antiga", () => {
    expect(temaAnoNovoParaUsuario(junior, true, new Date(2027, 0, 7))).toBe(false);
  });
  it("outra conta não pode ligar nem desligar a prévia", () => {
    vi.useFakeTimers(); vi.setSystemTime(antes);
    definirPreviaAnoNovo(outro, true); expect(lerPreviaAnoNovo()).toBe(false);
    definirPreviaAnoNovo(junior, true); expect(lerPreviaAnoNovo()).toBe(true);
    definirPreviaAnoNovo(outro, false); expect(lerPreviaAnoNovo()).toBe(true);
    definirPreviaAnoNovo(junior, false); expect(lerPreviaAnoNovo()).toBe(false);
  });
});
