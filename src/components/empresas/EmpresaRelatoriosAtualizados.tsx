import { useEffect, useRef, useState } from "react";
import { Download, FileSpreadsheet, FileText, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatDateBR } from "@/lib/date-utils";
import {
  gerarRelatoriosPortal,
  validarArquivoContrato,
  type ArquivoPortal,
} from "@/services/portalEmpresaRelatorios";

interface Props {
  contrato?: string | number | null;
}

export function EmpresaRelatoriosAtualizados({ contrato }: Props) {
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

    try {
      const resultado = await gerarRelatoriosPortal(String(contrato).trim(), controller.signal);
      resultado.forEach((arquivo) => validarArquivoContrato(contrato, arquivo, arquivo.nome_arquivo));
      if (controller.signal.aborted) return;
      setArquivos(resultado);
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
    <section className="rounded-lg border bg-card p-4 space-y-4" aria-labelledby="relatorios-atualizados-titulo">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 id="relatorios-atualizados-titulo" className="flex items-center gap-2 text-sm font-semibold">
            <FileText className="h-4 w-4 text-primary" />
            Relatórios atualizados do sistema
          </h3>
          <p className="text-xs text-muted-foreground">
            Somente download em PDF e Excel. Esta consulta não altera os Anexos da Implantação.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!contrato || !String(contrato).trim() || buscando}
          onClick={buscarRelatorios}
        >
          <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${buscando ? "animate-spin" : ""}`} />
          {buscando ? "Buscando relatórios..." : arquivos.length ? "Atualizar relatórios" : "Buscar relatórios atualizados"}
        </Button>
      </div>

      {!contrato || !String(contrato).trim() ? (
        <p className="text-sm text-muted-foreground">Informe o CÓD. CONTRATO no cadastro para baixar os relatórios.</p>
      ) : erro ? (
        <div role="alert" className="space-y-2">
          <p className="text-sm text-destructive">{erro}</p>
          <p className="text-xs text-muted-foreground">Nenhum arquivo foi anexado ou substituído.</p>
        </div>
      ) : arquivos.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {arquivos.map((arquivo) => {
            const isPdf = arquivo.tipo === "pdf";
            return (
              <div key={arquivo.job_id} className="min-w-0 rounded-md border bg-background/50 p-3 space-y-3">
                <div className="flex items-start gap-2">
                  {isPdf ? (
                    <FileText className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  ) : (
                    <FileSpreadsheet className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted-foreground">
                      {isPdf ? "Relatório de Vidas · PDF" : "OPS - Mensalidades · Excel"}
                    </p>
                    <p className="mt-1 break-words text-sm [overflow-wrap:anywhere]">{arquivo.nome_arquivo}</p>
                    {arquivo.atualizado_em && (
                      <p className="mt-1 text-xs text-muted-foreground">Atualizado em {formatDateBR(arquivo.atualizado_em)}</p>
                    )}
                  </div>
                </div>
                <Button type="button" variant="outline" size="sm" className="w-full" onClick={() => baixar(arquivo)}>
                  <Download className="mr-1.5 h-4 w-4" />
                  {isPdf ? "Baixar PDF" : "Baixar Excel"}
                </Button>
              </div>
            );
          })}
        </div>
      ) : !buscando ? (
        <p className="text-sm text-muted-foreground">Busque os relatórios mais recentes deste contrato para baixar.</p>
      ) : null}
    </section>
  );
}
