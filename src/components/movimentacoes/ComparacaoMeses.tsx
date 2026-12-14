import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { cpfsForEmpresaMes } from "@/lib/entradas-saidas-analyzer";
import { compararMeses, mesAnterior } from "@/lib/movimentacao-quantidade";
import { formatMesReferencia } from "@/lib/movimentacao-utils";
import { ArrowLeft } from "lucide-react";

type Empresa = { id: string; nome: string; codigo_contrato: string | null };

const formatar = (id: string) => id.length === 11 ? id.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4") : id;

function Lista({ titulo, itens }: { titulo: string; itens: string[] }) {
  return <div className="rounded-lg border p-3">
    <p className="text-sm font-medium">{titulo}: {itens.length}</p>
    {itens.length > 0 && <ul className="mt-2 max-h-48 overflow-y-auto text-xs text-muted-foreground grid grid-cols-2 gap-x-4 gap-y-1">{itens.map(i => <li key={i} className="tabular-nums">{formatar(i)}</li>)}</ul>}
  </div>;
}

/** Read-only: compares the reports of the two months before the chosen one and of the chosen one, never saving results. */
export function ComparacaoMeses({ empresa, mes, onVoltar }: { empresa: Empresa; mes: string; onVoltar: () => void }) {
  const m1 = mesAnterior(mes);
  const m2 = mesAnterior(m1);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["comparacao-meses", empresa.id, mes],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const [a, b, c] = await Promise.all([m2, m1, mes].map(m => cpfsForEmpresaMes(empresa.id, m)));
      return [{ de: m2, para: m1, res: compararMeses(a, b), faltaDe: a.size === 0, faltaPara: b.size === 0 }, { de: m1, para: mes, res: compararMeses(b, c), faltaDe: b.size === 0, faltaPara: c.size === 0 }];
    },
  });
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center gap-3">
      <Button type="button" variant="outline" size="sm" onClick={onVoltar}><ArrowLeft className="mr-2 h-4 w-4" />Voltar para a lista</Button>
      <p className="text-sm font-medium">{empresa.codigo_contrato ?? "—"} — {empresa.nome}</p>
    </div>
    <p className="text-xs text-muted-foreground">Comparação dos CPFs ou carteirinhas dos relatórios anexados em cada mês, com a mesma regra de Administradoras. Nada é alterado nem salvo.</p>
    {isLoading ? <p role="status">Lendo os relatórios dos três meses...</p> : isError ? <div role="alert">Não foi possível ler os relatórios. <Button type="button" variant="outline" onClick={() => refetch()}>Tentar novamente</Button></div> : data?.map(c => <section key={c.para} className="space-y-2" aria-label={`${formatMesReferencia(c.de)} para ${formatMesReferencia(c.para)}`}>
      <h3 className="text-sm font-semibold">{formatMesReferencia(c.de)} → {formatMesReferencia(c.para)}</h3>
      {c.res ? <>
        <p className="text-sm text-muted-foreground">{formatMesReferencia(c.de)}: {c.res.totalAnterior} · {formatMesReferencia(c.para)}: {c.res.totalAtual}</p>
        <div className="grid gap-3 md:grid-cols-2"><Lista titulo="Entraram" itens={c.res.entradas} /><Lista titulo="Saíram" itens={c.res.saidas} /></div>
      </> : <p className="text-sm text-muted-foreground">Sem relatório para comparar em {[c.faltaDe && formatMesReferencia(c.de), c.faltaPara && formatMesReferencia(c.para)].filter(Boolean).join(" e ")}. Isso não significa zero.</p>}
    </section>)}
  </div>;
}
