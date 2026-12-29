import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getStatusReajusteEmpresa } from "@/lib/reajuste-utils";

const empresa = { data_implantacao: "2024-02-01", status_empresa: "Ativa" };
const statusEm = (ano: number) => getStatusReajusteEmpresa(empresa, [], ano);

describe("Status Atrasado em Reajustes", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("não marca atraso em um ano que ainda não chegou", () => {
    vi.setSystemTime(new Date(2026, 11, 29));
    expect(statusEm(2027)).toBe("Pendente");
  });

  it("só marca atraso depois que o mês de reajuste do ano passou", () => {
    vi.setSystemTime(new Date(2027, 1, 28));
    expect(statusEm(2027)).toBe("Pendente");
    vi.setSystemTime(new Date(2027, 2, 1));
    expect(statusEm(2027)).toBe("Atrasado");
  });

  it("mantém o atraso de um ano anterior depois da virada do ano", () => {
    vi.setSystemTime(new Date(2027, 0, 5));
    expect(statusEm(2026)).toBe("Atrasado");
  });
});
