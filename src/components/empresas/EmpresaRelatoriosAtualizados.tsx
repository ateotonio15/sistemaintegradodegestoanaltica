import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Download, FileSpreadsheet, FileText, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatDateBR } from "@/lib/date-utils";
import { chaveBeneficiariosPdf, lerBeneficiariosUltimaPagina } from "@/lib/empresa-beneficiarios-pdf";
import {
  gerarRelatoriosPortal,
  validarArquivoContrato,
  type ArquivoPortal,
} from "@/services/portalEmpresaRelatorios";

interface Props {
  contrato?: string | number | null;
}

export function EmpresaRelatoriosAtualizados({ contrato }: Props) {
  const queryClient = useQueryClient();
  const [arquivos, setArquivos] = useState<ArquivoPortal[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [erro, setErro] = useState("");
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    controllerRef.current?.abort();
    setArquivos([]);
    setErro("");
    setBuscando(false);
    return () => controllerRef.current?.abort();
  }, [contrato]);

  const buscarRelatorios = async () => {
    if (!contrato || !String(contrato).trim()) return;

    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setBuscando(true);
    setErro("");
    setArquivos([]);
    await queryClient.resetQueries({ queryKey: chaveBeneficiariosPdf(contrato), exact: true });
    if (controller.signal.aborted) return;

    try {
      const resultado = await gerarRelatoriosPortal(String(contrato).trim(), controller.signal);
      resultado.forEach((arquivo) => validarArquivoContrato(contrato, arquivo, arquivo.nome_arquivo));
      if (controller.signal.aborted) return;
      setArquivos(resultado);
      const pdf = resultado.find(a => a.tipo === "pdf");
      if (pdf) {
        // Reuse the downloaded PDF; a summary failure must not hide valid files.
        try {
          const resumo = await lerBeneficiariosUltimaPagina(pdf.blob, String(contrato));
          if (!controller.signal.aborted) queryClient.setQueryData(chaveBeneficiariosPdf(contrato), resumo);
        } catch {
          // The dedicated quantity control allows a new consultation with visible errors.
        }
      }
    } catch (e) {
      if (!controller.signal.aborted) {
        setErro(e instanceof Error ? e.message : "Não foi possível buscar os relatórios atualizados.");
      }
    } finally {
      if (controllerRef.current === controller) {
        setBuscando(false);
        controllerRef.current = null;
      }
    }
  };

  const baixar = (arquivo: ArquivoPortal) => {
    try {
      validarArquivoContrato(contrato, arquivo, arquivo.nome_arquivo);
      const url = URL.createObjectURL(arquivo.blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = arquivo.nome_arquivo;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível baixar o relatório.");
    }
  };

  return (
    <section className="space-y-3 border-t pt-4" aria-labelledby="relatorios-atualizados-titulo" aria-busy={buscando}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h3 id="relatorios-atualizados-titulo" className="flex items-center gap-2 text-sm font-semibold">
            <FileText className="h-4 w-4 text-primary" />
            Relatórios atualizados do sistema
          </h3>
          <p className="text-xs text-muted-foreground">PDF de vidas · Excel de mensalidades</p>
        </div>
        <Button
          type="button"
          size="sm"
          variant={arquivos.length ? "outline" : "default"}
          className="h-auto min-h-9 shrink-0 self-start whitespace-normal text-left sm:self-auto"
          disabled={!contrato || !String(contrato).trim() || buscando}
          onClick={buscarRelatorios}
        >
          <RefreshCw className={`mr-1.5 h-3.5 w-3.5 shrink-0 ${buscando ? "animate-spin motion-reduce:animate-none" : ""}`} />
          {buscando ? "Buscando..." : arquivos.length ? "Atualizar relatórios" : "Buscar relatórios atualizados"}
        </Button>
      </div>

      {!contrato || !String(contrato).trim() ? (
        <p className="text-sm text-muted-foreground">Informe o CÓD. CONTRATO no cadastro para baixar os relatórios.</p>
      ) : erro ? (
        <div role="alert" className="border-l-2 border-destructive pl-3 space-y-1">
          <p className="text-sm text-destructive">{erro}</p>
          <p className="text-xs text-muted-foreground">Nenhum arquivo foi anexado ou substituído.</p>
        </div>
      ) : arquivos.length ? (
        <div className="divide-y rounded-md border bg-muted/20">
          {arquivos.map((arquivo) => {
            const isPdf = arquivo.tipo === "pdf";
            return (
              <div key={arquivo.job_id} className="flex min-w-0 flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                  {isPdf ? (
                    <FileText className="h-4 w-4" />
                  ) : (
                    <FileSpreadsheet className="h-4 w-4" />
                  )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">
                      {isPdf ? "Relatório de Vidas · PDF" : "OPS - Mensalidades · Excel"}
                    </p>
                    <p className="mt-0.5 break-words text-xs text-muted-foreground [overflow-wrap:anywhere]">{arquivo.nome_arquivo}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 text-primary"><CheckCircle2 className="h-3 w-3" />Disponível</span>
                      {arquivo.atualizado_em && <span>Atualizado em {formatDateBR(arquivo.atualizado_em)}</span>}
                    </div>
                  </div>
                </div>
                <Button type="button" variant="outline" size="sm" className="shrink-0 self-end sm:self-auto" onClick={() => baixar(arquivo)}>
                  <Download className="mr-1.5 h-4 w-4" />
                  {isPdf ? "Baixar PDF" : "Baixar Excel"}
                </Button>
              </div>
            );
          })}
        </div>
      ) : buscando ? (
        <p role="status" className="text-xs text-muted-foreground">Consultando o sistema interno…</p>
      ) : null}
    </section>
  );
}
