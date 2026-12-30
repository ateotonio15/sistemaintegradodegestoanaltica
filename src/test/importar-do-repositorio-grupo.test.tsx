import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ImportarDoRepositorioButton } from "@/components/movimentacoes/ImportarDoRepositorioButton";
import { buscarArquivosRepositorio, carregarArquivoRepositorio, conferirContextoRepositorio, localizarContratosRepositorio } from "@/services/importarDoRepositorio";
import { identificarContratoDoAnexo } from "@/lib/anexo-contrato-match";

vi.mock("@/services/importarDoRepositorio", () => ({ buscarArquivosRepositorio: vi.fn(), carregarArquivoRepositorio: vi.fn(), conferirContextoRepositorio: vi.fn(), localizarContratosRepositorio: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ select: () => ({ eq: () => ({ abortSignal: () => ({ single: async () => ({ data: { codigo_contrato: "1442", mes_referencia: "2026-12", periodo: "25-30" }, error: null }) }) }) }) }) } }));

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("AbortController", class extends AbortController {
    constructor() { super(); this.signal.throwIfAborted = () => { if (this.signal.aborted) throw new Error("Cancelado"); }; }
  });
  vi.mocked(conferirContextoRepositorio).mockResolvedValue("FIEAM");
  vi.mocked(localizarContratosRepositorio).mockImplementation(async (contexto) => ({ nomeGrupo: "FIEAM", contratos: [
    { empresaId: "fieam", contrato: "1442", nome: "FIEAM", contexto },
    { empresaId: "iel", contrato: "1443", nome: "IEL", contexto: { ...contexto, movimentacaoId: "mov-iel", empresaId: "iel", contrato: "1443" } },
    { empresaId: "senai", contrato: "1444", nome: "SENAI", contexto: null },
  ] }));
  vi.mocked(buscarArquivosRepositorio).mockImplementation(async (c) => [{ id: `arq-${c.contrato}`, tipo_relatorio: "Relatório de Vidas", nome_arquivo: `Vidas_Contrato_${c.contrato}_20261230.pdf`, versao: 1 } as Awaited<ReturnType<typeof buscarArquivosRepositorio>>[number]]);
  vi.mocked(carregarArquivoRepositorio).mockImplementation(async (a, c) => ({ job_id: a.id, nr_contrato: Number(c.contrato), tipo: "pdf", nome_arquivo: a.nome_arquivo, blob: new Blob(["%PDF-"]) }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("em grupo, localiza os relatórios de todos e anexa cada um no seu contrato", async () => {
  const anexar = vi.fn();
  render(<QueryClientProvider client={new QueryClient()}><ImportarDoRepositorioButton movimentacaoId="mov-fieam" empresaId="fieam" mes="2026-12" periodo="25-30" disabled={false} onBusy={vi.fn()} onImportar={anexar} /></QueryClientProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Importar do Repositório" }));
  await screen.findByText("1443 · IEL");
  expect(screen.getByText("Sem movimentação neste mês e período.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /^Importar arquivos$/ }));
  await waitFor(() => expect(anexar).toHaveBeenCalledTimes(2));
  expect(anexar.mock.calls.map(([arquivo, , destino]) => [arquivo.nr_contrato, destino])).toEqual([
    [1442, { movimentacaoId: "mov-fieam", empresaId: "fieam" }],
    [1443, { movimentacaoId: "mov-iel", empresaId: "iel" }],
  ]);
});

it("a hora no nome do arquivo não confunde o contrato dono do relatório", () => {
  const alvos = [{ empresaId: "fieam", codigo: "1442" }, { empresaId: "iel", codigo: "1443" }];
  expect(identificarContratoDoAnexo("Mensalidades_Contrato_1443_20261230_1442.xlsx", alvos)?.empresaId).toBe("iel");
});

it("sem mês e período informados pela tela (Administradoras), usa os da movimentação", async () => {
  render(<QueryClientProvider client={new QueryClient()}><ImportarDoRepositorioButton movimentacaoId="mov-fieam" empresaId="fieam" disabled={false} onBusy={vi.fn()} onImportar={vi.fn()} /></QueryClientProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Importar do Repositório" }));
  await screen.findByText("1443 · IEL");
  expect(vi.mocked(localizarContratosRepositorio).mock.calls[0][0]).toMatchObject({ mes: "2026-12", periodo: "25-30" });
});
