import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { gerarRelatorioPortal, validarArquivoContrato } from "@/services/portalEmpresaRelatorios";
import { chaveBeneficiariosPdf, lerBeneficiariosUltimaPagina, quantidadesPorAcomodacao } from "@/lib/empresa-beneficiarios-pdf";

export function EmpresaBeneficiariosAcomodacao({ contrato, enfermaria, apartamento }: {
  contrato?: string | number | null; enfermaria?: string | null; apartamento?: string | null;
}) {
  const consulta = useQuery({
    queryKey: chaveBeneficiariosPdf(contrato),
    enabled: false,
    retry: false,
    queryFn: async ({ signal }) => {
      const pdf = await gerarRelatorioPortal(contrato, "pdf", signal);
      validarArquivoContrato(contrato, pdf, pdf.nome_arquivo);
      const resumo = await lerBeneficiariosUltimaPagina(pdf.blob, String(contrato));
      signal.throwIfAborted();
      return resumo;
    },
  });
  const quantidades = consulta.data ? quantidadesPorAcomodacao(consulta.data, enfermaria, apartamento) : null;
  return (
    <div className="sm:col-span-2 border-t pt-3" aria-label="Beneficiários por acomodação" aria-busy={consulta.isFetching}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Beneficiários por acomodação</p>
        <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs text-muted-foreground" disabled={!contrato || consulta.isFetching} onClick={() => consulta.refetch()}>
          <RefreshCw className={`mr-1.5 h-3 w-3 ${consulta.isFetching ? "animate-spin motion-reduce:animate-none" : ""}`} />
          {consulta.isFetching ? "Consultando PDF..." : consulta.data ? "Atualizar quantidades" : "Consultar no PDF"}
        </Button>
      </div>
      {quantidades && !consulta.isFetching && !consulta.isError ? (
        <>
          <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            {(["enfermaria", "apartamento"] as const).map((tipo) => (
              <div key={tipo} className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-xs text-muted-foreground">{tipo === "enfermaria" ? "Enfermaria" : "Apartamento"}</span>
                <span className="font-semibold tabular-nums" title={quantidades[tipo] == null ? "Nenhum módulo identificado com segurança para o plano cadastrado nesta acomodação." : undefined}>
                  {quantidades[tipo] == null ? "Não identificado" : quantidades[tipo].toLocaleString("pt-BR")}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[10px] text-muted-foreground">Fonte: última página do PDF{consulta.data.impressoEm ? ` · Impresso em ${consulta.data.impressoEm}` : ""}</p>
        </>
      ) : (
        <p role={consulta.isError ? "alert" : "status"} className="mt-1 text-xs text-muted-foreground">
          {consulta.isFetching ? "Lendo o resumo do contrato, sem alterar o cadastro." : consulta.isError ? consulta.error.message : "Consulte o PDF ou use “Buscar relatórios atualizados”."}
        </p>
      )}
    </div>
  );
}