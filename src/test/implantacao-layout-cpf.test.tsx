import { useState } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ExcelJS from "exceljs";
import { COLUNAS_OBRIGATORIAS } from "@/lib/relatorio-vidas-validator";
import { Step5Vidas } from "@/components/implantacao/ImplantacaoWizard";

const mocks = vi.hoisted(() => ({ download: vi.fn(), invoke: vi.fn() }));
vi.mock("@/components/implantacao/AnexoPreviewDialog", () => ({ AnexoPreviewDialog: () => null }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { storage: { from: () => ({ download: mocks.download }) }, functions: { invoke: mocks.invoke } },
}));

afterEach(cleanup);
beforeEach(() => vi.clearAllMocks());

async function planilha(linhas: { cpf: string; nasc?: string; cns?: string }[]) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Vidas");
  sheet.addRow([...COLUNAS_OBRIGATORIAS]);
  linhas.forEach((l, i) => sheet.addRow(COLUNAS_OBRIGATORIAS.map((coluna) => ({
    "TIPO OPERACAO": "I", NOME: `Participante Teste ${i}`, CPF: l.cpf, "DATA NASC": l.nasc ?? "01/01/1990", "NR CARTAO SUS": l.cns ?? "",
  } as Record<string, string>)[coluna] ?? "")));
  const bytes = await workbook.xlsx.writeBuffer();
  mocks.download.mockResolvedValue({ data: { arrayBuffer: async () => bytes }, error: null });
}

function montar(update: ReturnType<typeof vi.fn>, anterior: unknown = null) {
  function Tela() {
    const [data, setData] = useState<any>({ id: "implantacao-teste", relatorio_validacao: anterior });
    return <Step5Vidas data={data} update={(patch: any) => { update(patch); setData((prev: any) => ({ ...prev, ...patch })); }}
      relAnexo={{ nome_arquivo: "vidas.xlsx", storage_path: "teste/vidas.xlsx" }} />;
  }
  render(<Tela />);
  fireEvent.click(screen.getByRole("button", { name: "Verificar Layout" }));
}

const OK = "52998224725", OK2 = "11144477735", CNS = "700000000000001", CNS2 = "898000000000002";
const ultimo = (update: ReturnType<typeof vi.fn>) => update.mock.lastCall?.[0].relatorio_validacao;

describe("Conferência CADSUS integrada à verificação de layout", () => {
  it("consulta só CPF e data válidos da planilha recém-lida e preenche o CNS ausente", async () => {
    await planilha([{ cpf: OK }, { cpf: "11111111111" }, { cpf: OK2, nasc: "31/02/1990" }]);
    mocks.invoke.mockResolvedValue({ data: { resultados: [{ linha: 2, status: "cns_preenchido", cns_cadsus: CNS, origem: "Integração Samel / CADSUS", consultado_em: "2026-12-12T15:33:00Z" }] }, error: null });
    const update = vi.fn();
    montar(update, { beneficiarios: [{ linha: 99, nome: "Anterior", cpf: OK2 }], colunas: [], colunas_ausentes: [], pendencias: [] });
    await waitFor(() => expect(ultimo(update).cadsus_resumo?.preenchidos).toBe(1));
    expect(mocks.invoke).toHaveBeenCalledTimes(1);
    expect(mocks.invoke.mock.calls[0]).toEqual(["conferir-cadsus", { body: { acao: "conferir", implantacao_id: "implantacao-teste", itens: [{ linha: 2, nome: "Participante Teste 0", cpf: OK, data_nasc: "01/01/1990", cns: null }] } }]);
    const r = ultimo(update);
    expect([r.cadsus_resumo.cpf_invalidos, r.cadsus_resumo.datas_invalidas, r.total_vidas]).toEqual([1, 1, 3]);
    expect(r.beneficiarios[0].cadsus).toMatchObject({ cns_final: CNS, origem_cns: "cadsus" });
    expect(await screen.findByText("1 CNS preenchidos automaticamente")).toBeTruthy();
  });

  it("falha técnica vira consulta indisponível e 'Tentar novamente' reconsulta só as falhas", async () => {
    await planilha([{ cpf: OK, cns: CNS }, { cpf: OK2 }]);
    mocks.invoke.mockResolvedValueOnce({ data: { resultados: [{ linha: 2, status: "cns_conferido", cns_cadsus: CNS }, { linha: 3, status: "indisponivel", origem: "erro_tecnico" }] }, error: null });
    const update = vi.fn();
    montar(update);
    await waitFor(() => expect(ultimo(update).cadsus_resumo?.indisponiveis).toBe(1));
    expect(ultimo(update).total_vidas).toBe(2);
    mocks.invoke.mockResolvedValueOnce({ data: { resultados: [{ linha: 3, status: "nao_localizado" }] }, error: null });
    fireEvent.click(await screen.findByRole("button", { name: "Tentar novamente 1" }));
    await waitFor(() => expect(ultimo(update).cadsus_resumo?.nao_localizados).toBe(1));
    expect(mocks.invoke.mock.calls[1][1].body.itens.map((i: any) => i.linha)).toEqual([3]);
    expect(ultimo(update).beneficiarios[0].cadsus.status).toBe("cns_conferido");
  });

  it("serviço fora do ar marca todos como indisponíveis, sem erro cadastral", async () => {
    await planilha([{ cpf: OK }]);
    mocks.invoke.mockRejectedValue(new Error("timeout"));
    const update = vi.fn();
    montar(update);
    await waitFor(() => expect(ultimo(update).cadsus_resumo?.indisponiveis).toBe(1));
    expect(ultimo(update).erros).toBe(0);
  });

  it("CNS divergente não é trocado até a escolha, que é registrada no servidor", async () => {
    await planilha([{ cpf: OK, cns: CNS2 }]);
    mocks.invoke.mockResolvedValueOnce({ data: { resultados: [{ linha: 2, status: "cns_divergente", cns_cadsus: CNS }] }, error: null });
    const update = vi.fn();
    montar(update);
    await waitFor(() => expect(ultimo(update).cadsus_resumo?.divergencias).toBe(1));
    expect(ultimo(update).beneficiarios[0].cadsus.cns_final).toBe(CNS2);
    fireEvent.click(screen.getByRole("button", { name: /Visualizar Mais/ }));
    expect(await screen.findByText("Os dois cartões são diferentes. Nada foi substituído.")).toBeTruthy();
    expect(screen.getAllByText(CNS2, { exact: false }).length).toBeGreaterThan(0);
    expect(screen.getAllByText(CNS, { exact: false }).length).toBeGreaterThan(0);
    mocks.invoke.mockResolvedValueOnce({ data: { ok: true }, error: null });
    fireEvent.click(screen.getByRole("button", { name: "Usar CNS do CADSUS" }));
    await waitFor(() => expect(ultimo(update).beneficiarios[0].cadsus.cns_final).toBe(CNS));
    expect(mocks.invoke.mock.calls[1][1].body).toMatchObject({ acao: "escolha", escolha: "cadsus", item: { linha: 2, cns: CNS2 } });
    expect(ultimo(update).cadsus_resumo.divergencias).toBe(0);
  });

  it("sem CPF ou data válidos, nada é consultado", async () => {
    await planilha([{ cpf: "11111111111" }]);
    const update = vi.fn();
    montar(update);
    await waitFor(() => expect(ultimo(update).cadsus_resumo?.cpf_invalidos).toBe(1));
    expect(mocks.invoke).not.toHaveBeenCalled();
  });
});
