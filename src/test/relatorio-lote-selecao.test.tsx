import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RelatorioLoteDialog } from "@/components/movimentacoes/RelatorioLoteDialog";
const mocks = vi.hoisted(() => ({ gerar: vi.fn(), enviar: vi.fn(), consultar: vi.fn(), toast: vi.fn() }));
vi.mock("@/services/portalEmpresaRelatorios", () => ({ gerarRelatoriosPortal: mocks.gerar }));
vi.mock("@/services/enviarRelatoriosPortal", () => ({ enviarRelatoriosPortal: mocks.enviar }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: mocks.toast }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ select: () => ({ eq: (_: string, id: string) => ({ maybeSingle: () => mocks.consultar(id) }) }) }) } }));
const items = ["Alfa", "Beta"].map((nome, index) => ({ id: String(index), empresaId: null, nome, contrato: String(100 + index), periodo: "20-25", destinatarios: `${nome}@exemplo.com`, cc: "" }));
function abrir() {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}><RelatorioLoteDialog items={items} resumo={{ selecionadas: 4, prontas: 2, semDestinatario: 1, comErro: 1 }} contexto="Dez/2026 · Período 20-25" onClose={vi.fn()} /></QueryClientProvider>);
}
beforeEach(() => {
  vi.clearAllMocks();
  mocks.gerar.mockResolvedValue([]); mocks.enviar.mockResolvedValue({});
  mocks.consultar.mockImplementation(async (id: string) => ({ data: { status: "Pronto para envio", confirmacao: "Aguardando", destinatarios: items.find(i => i.id === id)!.destinatarios, cc: "" }, error: null }));
});
afterEach(cleanup);
it("permite desmarcar todas e selecionar todas, bloqueando o envio vazio", () => {
  abrir();
  fireEvent.click(screen.getByRole("button", { name: "Desmarcar todas" }));
  expect(screen.getByRole("button", { name: "Confirmar envio" })).toBeDisabled();
  expect(screen.getByRole("checkbox", { name: "Selecionar Alfa, contrato 100" })).not.toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: "Selecionar todas" }));
  expect(screen.getByRole("checkbox", { name: "Selecionar Beta, contrato 101" })).toBeChecked();
  expect(screen.getByRole("button", { name: "Confirmar envio" })).toBeEnabled();
  expect(mocks.enviar).not.toHaveBeenCalled();
});
it("gera e envia somente a empresa mantida na seleção", async () => {
  abrir();
  fireEvent.click(screen.getByRole("checkbox", { name: "Selecionar Alfa, contrato 100" }));
  expect(screen.getByText("1 de 2 empresas prontas selecionadas")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Confirmar envio" }));
  await waitFor(() => expect(screen.getByText("E-mail enviado")).toBeInTheDocument());
  expect(mocks.gerar).toHaveBeenCalledTimes(1);
  expect(mocks.gerar).toHaveBeenCalledWith("101", expect.any(AbortSignal));
  expect(mocks.enviar).toHaveBeenCalledTimes(1);
  expect(mocks.enviar).toHaveBeenCalledWith(expect.objectContaining({ movimentacaoId: "1", contrato: "101" }));
  expect(screen.getByRole("checkbox", { name: "Selecionar Alfa, contrato 100" })).toBeDisabled();
});
it("trava a seleção durante o envio e preserva a conferência do registro", async () => {
  let concluir!: (value: unknown) => void;
  mocks.gerar.mockImplementation(() => new Promise(resolve => { concluir = resolve; }));
  abrir();
  fireEvent.click(screen.getByRole("checkbox", { name: "Selecionar Alfa, contrato 100" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar envio" }));
  await waitFor(() => expect(mocks.gerar).toHaveBeenCalled());
  expect(screen.getByRole("checkbox", { name: "Selecionar Beta, contrato 101" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Selecionar todas" })).toBeDisabled();
  concluir([]);
  await waitFor(() => expect(screen.getByText("E-mail enviado")).toBeInTheDocument());
  expect(mocks.consultar).toHaveBeenCalledWith("1");
});
it("consulta o texto da empresa escolhida sem gerar, enviar ou alterar a seleção", async () => {
  mocks.consultar.mockResolvedValue({ data: { mes_referencia: "2026-12", periodo: "20-25", empresas: { nome: "Beta", codigo_contrato: "101" } }, error: null });
  abrir();
  fireEvent.click(screen.getByRole("checkbox", { name: "Selecionar Alfa, contrato 100" }));
  fireEvent.click(screen.getByRole("button", { name: "Visualizar e-mail de Beta, contrato 101" }));
  expect(await screen.findByText("RELATORIOS PARA CONFERENCIA EMPRESA 101 - BETA")).toBeInTheDocument();
  expect(screen.getByText(/solicito que nos informem até o dia 25\/12\/2026/)).toBeInTheDocument();
  expect(mocks.consultar).toHaveBeenCalledWith("1");
  expect(mocks.gerar).not.toHaveBeenCalled();
  expect(mocks.enviar).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Voltar ao envio" }));
  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Prévia do E-mail" })).not.toBeInTheDocument());
  expect(screen.getByRole("checkbox", { name: "Selecionar Alfa, contrato 100" })).not.toBeChecked();
  expect(screen.getByRole("checkbox", { name: "Selecionar Beta, contrato 101" })).toBeChecked();
});
it("mostra a falha da consulta e permite tentar novamente sem enviar", async () => {
  mocks.consultar.mockResolvedValueOnce({ data: null, error: new Error("Falha") });
  abrir();
  fireEvent.click(screen.getByRole("button", { name: "Visualizar e-mail de Alfa, contrato 100" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar a prévia do e-mail.");
  mocks.consultar.mockResolvedValue({ data: { mes_referencia: "2026-12", periodo: "20-25", empresas: { nome: "Alfa", codigo_contrato: "100" } }, error: null });
  fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
  expect(await screen.findByText("RELATORIOS PARA CONFERENCIA EMPRESA 100 - ALFA")).toBeInTheDocument();
  expect(mocks.enviar).not.toHaveBeenCalled();
});
