import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { EmpresaRelatoriosAtualizados } from "@/components/empresas/EmpresaRelatoriosAtualizados";
import { gerarRelatoriosPortal } from "@/services/portalEmpresaRelatorios";
import { supabase } from "@/integrations/supabase/client";

vi.mock("@/services/portalEmpresaRelatorios", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/services/portalEmpresaRelatorios")>(),
  gerarRelatoriosPortal: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: vi.fn(), storage: { from: vi.fn() } },
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const pdf = {
  job_id: "job-pdf-2490",
  nr_contrato: 2490,
  tipo: "pdf" as const,
  nome_arquivo: "Vidas_Contrato_2490_20261207.pdf",
  blob: new Blob(["%PDF-1.7"], { type: "application/pdf" }),
};
const excel = {
  job_id: "job-xlsx-2490",
  nr_contrato: 2490,
  tipo: "xlsx" as const,
  nome_arquivo: "Mensalidades_Contrato_2490_20261207.xlsx",
  blob: new Blob(["PK"], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
};

beforeEach(() => {
  vi.stubGlobal("URL", {
    createObjectURL: vi.fn(() => "blob:relatorio-2490"),
    revokeObjectURL: vi.fn(),
  });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe("relatórios atualizados nos detalhes da empresa", () => {
  it("baixa PDF e Excel do contrato aberto sem gravar nos anexos da implantação", async () => {
    vi.mocked(gerarRelatoriosPortal).mockResolvedValue([pdf, excel]);
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    render(<EmpresaRelatoriosAtualizados contrato="2490" />);

    fireEvent.click(screen.getByRole("button", { name: "Buscar relatórios atualizados" }));
    await screen.findByRole("button", { name: "Baixar PDF" });
    fireEvent.click(screen.getByRole("button", { name: "Baixar PDF" }));
    fireEvent.click(screen.getByRole("button", { name: "Baixar Excel" }));

    expect(gerarRelatoriosPortal).toHaveBeenCalledWith("2490", expect.any(AbortSignal));
    expect(click).toHaveBeenCalledTimes(2);
    expect(URL.createObjectURL).toHaveBeenCalledWith(pdf.blob);
    expect(URL.createObjectURL).toHaveBeenCalledWith(excel.blob);
    expect(supabase.from).not.toHaveBeenCalled();
    expect(supabase.storage.from).not.toHaveBeenCalled();
  });

  it("bloqueia o download quando o arquivo retornado é de outro contrato", async () => {
    vi.mocked(gerarRelatoriosPortal).mockResolvedValue([{ ...pdf, nome_arquivo: "Vidas_Contrato_2192_20261207.pdf" }]);
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    render(<EmpresaRelatoriosAtualizados contrato="2490" />);

    fireEvent.click(screen.getByRole("button", { name: "Buscar relatórios atualizados" }));
    await screen.findByRole("alert");

    expect(click).not.toHaveBeenCalled();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Baixar PDF" })).not.toBeInTheDocument();
  });

  it("não consulta o sistema interno quando a empresa não tem contrato", async () => {
    render(<EmpresaRelatoriosAtualizados contrato={null} />);
    expect(screen.getByRole("button", { name: "Buscar relatórios atualizados" })).toBeDisabled();
    await waitFor(() => expect(gerarRelatoriosPortal).not.toHaveBeenCalled());
  });
});
