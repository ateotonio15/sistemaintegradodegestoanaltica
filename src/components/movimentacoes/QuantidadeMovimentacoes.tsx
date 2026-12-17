import { useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMesReferencia } from "@/lib/movimentacao-utils";
import { compararMeses, contarInclusoesVigencia, entradasConsolidadasContrato, mesAnterior } from "@/lib/movimentacao-quantidade";
import { cpfsForEmpresaMes } from "@/lib/entradas-saidas-analyzer";
import { ComparacaoMeses } from "@/components/movimentacoes/ComparacaoMeses";
import { ArrowLeftRight, Building2, Calculator, CalendarDays, CheckCircle2, Info, ListChecks, LogIn, LogOut, Search, type LucideIcon } from "lucide-react";

type Empresa = { id: string; nome: string; codigo_contrato: string | null };

function Indicador({ titulo, valor, descricao, icone: Icone, destaque = false }: { titulo: string; valor: number | string; descricao: string; icone: LucideIcon; destaque?: boolean }) {
  return <div className={`rounded-xl border p-4 ${destaque ? "border-primary/30 bg-primary/5" : "bg-card"}`}>
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{titulo}</p>
        <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight">{valor}</p>
      </div>
      <span className="rounded-lg bg-primary/10 p-2 text-primary"><Icone className="h-4 w-4" /></span>
    </div>
    <p className="mt-1 text-xs text-muted-foreground">{descricao}</p>
  </div>;
}

export function QuantidadeMovimentacoes({ empresas, mesInicial, meses }: { empresas: Empresa[]; mesInicial: string; meses: string[] }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [mes, setMes] = useState(mesInicial);
  const [busca, setBusca] = useState("");
  const [comparando, setComparando] = useState<Empresa | null>(null);
  // On-demand results for contracts without a saved calculation; kept in memory only. null = no readable report.
  const [calculados, setCalculados] = useState<Record<string, { entradas: number; saidas: number } | null>>({});
  const [progresso, setProgresso] = useState<{ feitos: number; total: number } | null>(null);
  const execucao = useRef(0);
  const calcular = async (alvos: Empresa[], mesAlvo: string) => {
    const minha = ++execucao.current;
    setProgresso({ feitos: 0, total: alvos.length });
    const fila = [...alvos];
    let feitos = 0;
    await Promise.all(Array.from({ length: 3 }, async () => {
      for (let e = fila.shift(); e && execucao.current === minha; e = fila.shift()) {
        let res: { entradas: number; saidas: number } | null = null;
        try {
          const [anterior, atual] = await Promise.all([cpfsForEmpresaMes(e.id, mesAnterior(mesAlvo)), cpfsForEmpresaMes(e.id, mesAlvo)]);
          const c = compararMeses(anterior, atual);
          res = c && { entradas: c.entradas.length, saidas: c.saidas.length };
        } catch { res = null; }
        if (execucao.current !== minha) return;
        const chave = `${e.id}|${mesAlvo}`;
        setCalculados(prev => ({ ...prev, [chave]: res }));
        setProgresso({ feitos: ++feitos, total: alvos.length });
      }
    }));
    if (execucao.current === minha) setProgresso(null);
  };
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
  const linhas = data ? visiveis.map(empresa => {
    const h = data.historicos.get(empresa.id);
    const v = data.vigencia.get(empresa.id) ?? 0;
    const c = h ? undefined : calculados[`${empresa.id}|${mes}`];
    const q = h ?? c;
    const entradas = entradasConsolidadasContrato(q?.entradas, v);
    return { empresa, h, v, c, q, entradas, temEntradas: Boolean(q || v), total: q ? entradas + q.saidas : null };
  }) : [];
  const faltam = data ? visiveis.filter(e => !data.historicos.get(e.id) && calculados[`${e.id}|${mes}`] === undefined) : [];
  const resumo = {
    entradas: linhas.some(l => l.temEntradas) ? linhas.reduce((total, l) => total + (l.temEntradas ? l.entradas : 0), 0) : null,
    saidas: linhas.some(l => l.q) ? linhas.reduce((total, l) => total + (l.q?.saidas ?? 0), 0) : null,
    total: linhas.some(l => l.total !== null) ? linhas.reduce((total, l) => total + (l.total ?? 0), 0) : null,
  };
  const numero = (valor: number | null) => valor === null ? "—" : valor.toLocaleString("pt-BR");

  return <Dialog open={open} onOpenChange={value => { setOpen(value); setComparando(null); execucao.current++; setProgresso(null); if (value) setMes(mesInicial); }}>
    <DialogTrigger asChild><Button type="button" variant="outline" size="sm" className="rounded-lg"><ArrowLeftRight className="mr-2 h-4 w-4" />Quantidade de movimentações</Button></DialogTrigger>
    <DialogContent className="flex max-h-[92dvh] w-[calc(100vw-1.5rem)] max-w-7xl flex-col gap-0 overflow-hidden p-0 sm:w-[calc(100vw-3rem)]">
      <div className="border-b bg-muted/20 px-5 py-5 pr-12 sm:px-6">
        <DialogHeader className="space-y-2">
          <DialogTitle className="text-xl">Quantidade de movimentações</DialogTitle>
          <DialogDescription className="max-w-4xl leading-relaxed">Consulta por contrato e mês, com a mesma regra de Administradoras. Entradas incluem fechamento e vigência; reativações aparecem separadas.</DialogDescription>
        </DialogHeader>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="space-y-5 p-4 sm:p-6">
          <section className="rounded-xl border bg-muted/10 p-4" aria-label="Filtros da consulta">
            <div className="grid gap-4 md:grid-cols-[220px_minmax(0,1fr)]">
              <div className="space-y-2">
                <Label htmlFor="quantidade-mes" className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-primary" />Mês da consulta</Label>
                <Select value={mes} onValueChange={value => { execucao.current++; setProgresso(null); setMes(value); }}>
                  <SelectTrigger id="quantidade-mes" className="w-full bg-card"><SelectValue /></SelectTrigger>
                  <SelectContent>{meses.map(m => <SelectItem key={m} value={m}>{formatMesReferencia(m)}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="quantidade-busca" className="flex items-center gap-2"><Search className="h-4 w-4 text-primary" />Contrato ou empresa</Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="quantidade-busca" className="bg-card pl-9" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar pelo nome ou número do contrato" />
                </div>
              </div>
            </div>
          </section>

          {comparando ? <ComparacaoMeses empresa={comparando} mes={mes} onVoltar={() => setComparando(null)} /> : <>
            <section className="rounded-xl border border-primary/20 bg-primary/5 p-4" aria-label="Cálculo das quantidades">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex gap-3">
                  <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Consulta segura, sem alterar registros</p>
                    <p className="max-w-3xl text-xs leading-relaxed text-muted-foreground">Contratos sem resultado em Administradoras aparecem como “Sem cálculo”. Calcule pelas planilhas anexadas do mês e do mês anterior. “Sem relatório” não significa zero.</p>
                  </div>
                </div>
                {data && <div className="flex shrink-0 flex-wrap items-center gap-3">
                  {faltam.length > 0 ? <Button type="button" size="sm" disabled={!!progresso} onClick={() => calcular(faltam, mes)}>
                    <Calculator className="mr-2 h-4 w-4" />Calcular quantidades<Badge variant="secondary" className="ml-2 px-2">{faltam.length}</Badge>
                  </Button> : <p className="flex items-center gap-2 text-sm text-muted-foreground"><CheckCircle2 className="h-4 w-4 text-primary" />Nenhum cálculo pendente</p>}
                  {progresso && <><p role="status" className="text-sm text-muted-foreground">Calculando {progresso.feitos} de {progresso.total}...</p><Button type="button" variant="outline" size="sm" onClick={() => { execucao.current++; setProgresso(null); }}>Parar</Button></>}
                </div>}
              </div>
            </section>

            {isLoading ? <div role="status" className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">Carregando quantidades...</div> : isError ? <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">Não foi possível consultar as quantidades.<Button type="button" variant="outline" onClick={() => refetch()}>Tentar novamente</Button></div> : data && <>
              <section aria-label="Resumo dos contratos exibidos">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold">Resumo da consulta</h3>
                  <p className="text-xs text-muted-foreground">Totais somente dos contratos com resultado no filtro atual.</p>
                </div>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <Indicador titulo="Contratos" valor={visiveis.length} descricao="Na lista exibida" icone={Building2} />
                  <Indicador titulo="Entradas" valor={numero(resumo.entradas)} descricao="Fechamento e vigência" icone={LogIn} />
                  <Indicador titulo="Saídas" valor={numero(resumo.saidas)} descricao="Nos resultados disponíveis" icone={LogOut} />
                  <Indicador titulo="Movimentações" valor={numero(resumo.total)} descricao="Entradas + saídas" icone={ListChecks} destaque />
                </div>
              </section>

              <section className="overflow-hidden rounded-xl border bg-card" aria-label="Movimentações por contrato">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/20 px-4 py-3">
                  <div>
                    <h3 className="text-sm font-semibold">Movimentações por contrato</h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">Resultados de {formatMesReferencia(mes)}</p>
                  </div>
                  <Badge variant="outline">{visiveis.length} {visiveis.length === 1 ? "contrato" : "contratos"}</Badge>
                </div>
                <div className="overflow-x-auto">
                  <Table className="min-w-[1080px]">
                    <TableHeader><TableRow className="bg-muted/30 hover:bg-muted/30"><TableHead className="pl-4">Contrato</TableHead><TableHead>Empresa</TableHead><TableHead>Mês</TableHead><TableHead className="text-center">Entradas</TableHead><TableHead className="text-center">Saídas</TableHead><TableHead className="text-center">Reativações</TableHead><TableHead className="text-center">Total de movimentações</TableHead><TableHead className="pr-4 text-right">Comparação</TableHead></TableRow></TableHeader>
                    <TableBody>{linhas.map(({ empresa: e, h, v, c, q, entradas, temEntradas, total }) => <TableRow key={e.id} className="hover:bg-muted/20">
                      <TableCell className="pl-4"><Badge variant="outline" className="font-mono tabular-nums">{e.codigo_contrato ?? "—"}</Badge></TableCell>
                      <TableCell><p className="max-w-[320px] text-sm font-medium leading-5" title={e.nome}>{e.nome}</p></TableCell>
                      <TableCell><Badge variant="secondary" className="whitespace-nowrap font-normal">{formatMesReferencia(mes)}</Badge></TableCell>
                      <TableCell className="text-center">{temEntradas ? <div className="flex flex-col items-center gap-1"><Badge variant="soft" className="min-w-10 justify-center text-sm tabular-nums">{entradas}</Badge>{v > 0 && <p className="whitespace-nowrap text-[11px] text-muted-foreground">{q?.entradas ?? 0} fech. + {v} vig.</p>}</div> : <Badge variant="outline" className="whitespace-nowrap font-normal text-muted-foreground">{c === null ? "Sem relatório" : "Sem cálculo"}</Badge>}</TableCell>
                      <TableCell className="text-center">{q ? <span className={`inline-flex min-w-10 justify-center rounded-full px-2.5 py-1 text-sm font-semibold tabular-nums ${q.saidas > 0 ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"}`}>{q.saidas}</span> : <span className="text-muted-foreground">—</span>}</TableCell>
                      <TableCell className="text-center tabular-nums">{h ? h.reativacoes ?? 0 : <span className="text-muted-foreground">—</span>}</TableCell>
                      <TableCell className="text-center">{total === null ? <span className="text-muted-foreground">—</span> : <Badge className="min-w-11 justify-center text-sm tabular-nums">{total}</Badge>}</TableCell>
                      <TableCell className="pr-4 text-right"><Button type="button" variant="ghost" size="sm" className="text-primary hover:bg-primary/10 hover:text-primary" onClick={() => setComparando(e)} aria-label={`Comparar meses de ${e.nome}`}><ArrowLeftRight className="mr-2 h-4 w-4" />Comparar meses</Button></TableCell>
                    </TableRow>)}{visiveis.length === 0 && <TableRow><TableCell colSpan={8} className="py-10 text-center"><Building2 className="mx-auto mb-2 h-6 w-6 text-muted-foreground" /><p className="text-sm text-muted-foreground">Nenhum contrato encontrado.</p></TableCell></TableRow>}</TableBody>
                  </Table>
                </div>
              </section>
            </>}
          </>}
        </div>
      </div>
    </DialogContent>
  </Dialog>;
}
