import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMesReferencia } from "@/lib/movimentacao-utils";
import { contarInclusoesVigencia, entradasConsolidadasContrato } from "@/lib/movimentacao-quantidade";
import { ComparacaoMeses } from "@/components/movimentacoes/ComparacaoMeses";
import { ArrowLeftRight } from "lucide-react";

type Empresa = { id: string; nome: string; codigo_contrato: string | null };

export function QuantidadeMovimentacoes({ empresas, mesInicial, meses }: { empresas: Empresa[]; mesInicial: string; meses: string[] }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [mes, setMes] = useState(mesInicial);
  const [busca, setBusca] = useState("");
  const [comparando, setComparando] = useState<Empresa | null>(null);
  const ids = useMemo(() => empresas.map(e => e.id).sort(), [empresas]);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["quantidade-movimentacoes", user?.id, mes, ids],
    enabled: open && !!user,
    queryFn: async () => {
      const historicos = [];
      const inclusoes = [];
      // Keep request size bounded and page each result, including large contracts.
      for (let i = 0; i < ids.length; i += 100) {
        const lote = ids.slice(i, i + 100);
        for (let offset = 0; ; offset += 1000) {
          const { data: rows, error } = await supabase.from("vidas_historico_administradoras")
            .select("empresa_id, entradas, saidas, reativacoes, total_atual, total_anterior")
            .eq("mes_referencia", mes).in("empresa_id", lote).order("empresa_id").range(offset, offset + 999);
          if (error) throw error;
          historicos.push(...(rows ?? []));
          if ((rows?.length ?? 0) < 1000) break;
        }
        for (let offset = 0; ; offset += 1000) {
          const { data: rows, error } = await supabase.from("inclusoes_vigencia")
            .select("empresa_id, status, movimentacoes!inner(mes_referencia)")
            .eq("movimentacoes.mes_referencia", mes).in("empresa_id", lote).order("id").range(offset, offset + 999);
          if (error) throw error;
          inclusoes.push(...(rows ?? []));
          if ((rows?.length ?? 0) < 1000) break;
        }
      }
      return { historicos: new Map(historicos.map(h => [h.empresa_id, h])), vigencia: contarInclusoesVigencia(inclusoes, mes) };
    },
  });
  const visiveis = empresas.filter(e => `${e.nome} ${e.codigo_contrato ?? ""}`.toLocaleLowerCase("pt-BR").includes(busca.toLocaleLowerCase("pt-BR")));
  return <Dialog open={open} onOpenChange={value => { setOpen(value); setComparando(null); if (value) setMes(mesInicial); }}>
    <DialogTrigger asChild><Button type="button" variant="outline" size="sm" className="rounded-lg"><ArrowLeftRight className="mr-2 h-4 w-4" />Quantidade de movimentações</Button></DialogTrigger>
    <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
      <DialogHeader><DialogTitle>Quantidade de movimentações</DialogTitle><DialogDescription>Consulta por contrato e mês, com a mesma regra de Administradoras. Entradas incluem fechamento e vigência; reativações aparecem separadas.</DialogDescription></DialogHeader>
      <div className="flex flex-wrap gap-4">
        <div className="space-y-1"><Label htmlFor="quantidade-mes">Mês da consulta</Label><Select value={mes} onValueChange={setMes}><SelectTrigger id="quantidade-mes" className="w-40"><SelectValue /></SelectTrigger><SelectContent>{meses.map(m => <SelectItem key={m} value={m}>{formatMesReferencia(m)}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1 flex-1 min-w-48"><Label htmlFor="quantidade-busca">Contrato ou empresa</Label><Input id="quantidade-busca" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar pelo nome ou número do contrato" /></div>
      </div>
      {comparando ? <ComparacaoMeses empresa={comparando} mes={mes} onVoltar={() => setComparando(null)} /> : <>
      <p className="text-xs text-muted-foreground">Resultados já calculados em Administradoras. “Sem cálculo” não significa zero. Esta consulta não altera vidas, anexos ou movimentações.</p>
      {isLoading ? <p role="status">Carregando quantidades...</p> : isError ? <div role="alert">Não foi possível consultar as quantidades. <Button type="button" variant="outline" onClick={() => refetch()}>Tentar novamente</Button></div> : data && <Table>
        <TableHeader><TableRow><TableHead>Contrato</TableHead><TableHead>Empresa</TableHead><TableHead>Mês</TableHead><TableHead className="text-right">Entradas</TableHead><TableHead className="text-right">Saídas</TableHead><TableHead className="text-right">Reativações</TableHead><TableHead className="text-right">Total de movimentações</TableHead><TableHead className="text-right">Comparação</TableHead></TableRow></TableHeader>
        <TableBody>{visiveis.map(e => { const h = data.historicos.get(e.id); const v = data.vigencia.get(e.id) ?? 0; const entradas = entradasConsolidadasContrato(h?.entradas, v); return <TableRow key={e.id}>
          <TableCell>{e.codigo_contrato ?? "—"}</TableCell><TableCell>{e.nome}</TableCell><TableCell className="whitespace-nowrap">{formatMesReferencia(mes)}</TableCell>
          <TableCell className="text-right">{h || v ? <><span>{entradas}</span>{v > 0 && <p className="text-xs text-muted-foreground">{h?.entradas ?? 0} fech. + {v} vig.</p>}</> : "Sem cálculo"}</TableCell>
          <TableCell className="text-right">{h ? h.saidas : "—"}</TableCell><TableCell className="text-right">{h ? h.reativacoes ?? 0 : "—"}</TableCell><TableCell className="text-right font-semibold">{h ? entradas + h.saidas : "—"}</TableCell>
          <TableCell className="text-right"><Button type="button" variant="outline" size="sm" onClick={() => setComparando(e)} aria-label={`Comparar meses de ${e.nome}`}>Comparar meses</Button></TableCell>
        </TableRow>; })}{visiveis.length === 0 && <TableRow><TableCell colSpan={8} className="text-center">Nenhum contrato encontrado.</TableCell></TableRow>}</TableBody>
      </Table>}
      </>}
    </DialogContent>
  </Dialog>;
}
