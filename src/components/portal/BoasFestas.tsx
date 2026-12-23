import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Gift, RefreshCw, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { horarioBoasFestas, rotuloAberturaBoasFestas, situacoesBoasFestas } from "@/lib/boas-festas-consulta";

type Consulta = { resumo: { total: number; enviados: number; nao_enviados: number; sem_email: number; aberturas: number; sem_rastreamento: number }; total_filtrado: number; itens: { id: string; contrato: string; empresa: string; situacao: string; abertura: string; destinatarios: string | null; cc: string | null; enviado_em: string | null; aberto_em: string | null; aberto_vezes: number | null }[] };

export function BoasFestas() {
  const [params, setParams] = useSearchParams();
  const atual = Number(new Intl.DateTimeFormat("en", { timeZone: "America/Manaus", year: "numeric" }).format(new Date()));
  const ano = Math.min(2100, Math.max(2000, Number(params.get("bf_ano")) || atual));
  const busca = params.get("bf_busca") ?? "", situacao = params.get("bf_situacao") ?? "todos", abertura = params.get("bf_abertura") ?? "todos";
  const pagina = Math.max(1, Number(params.get("bf_pagina")) || 1);
  const alterar = (chave: string, valor: string) => setParams(p => { p.set(chave, valor); if (chave !== "bf_pagina") p.delete("bf_pagina"); return p; }, { replace: true });
  const q = useQuery({ queryKey: ["boas-festas-consulta", ano, busca, situacao, abertura, pagina], queryFn: async () => {
    const { data, error } = await supabase.rpc("consultar_boas_festas", { p_ano: ano, p_busca: busca, p_situacao: situacao, p_abertura: abertura, p_pagina: pagina });
    if (error) throw error; return data as unknown as Consulta;
  }, refetchInterval: 60000 });
  const resumo = q.data?.resumo;
  const paginas = Math.max(1, Math.ceil((q.data?.total_filtrado ?? 0) / 30));
  return <div className="space-y-4">
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div><CardTitle className="flex items-center gap-2 text-lg"><Gift className="h-5 w-5 text-primary" />E-mails de Boas Festas</CardTitle><CardDescription className="mt-1">Acompanhe os envios de dezembro e as aberturas registradas. Esta consulta não dispara e-mails.</CardDescription></div>
        <Button variant="outline" disabled={q.isFetching} onClick={() => q.refetch()}><RefreshCw className="mr-2 h-4 w-4" />Atualizar</Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[["Empresas", resumo?.total], ["Enviados", resumo?.enviados], ["Não enviados", resumo?.nao_enviados], ["Sem e-mail", resumo?.sem_email], ["Aberturas registradas", resumo?.aberturas]].map(([nome, valor]) => <div key={nome} className="rounded-lg border bg-muted/20 p-3"><p className="text-xs text-muted-foreground">{nome}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{q.isError ? "—" : valor ?? "…"}</p></div>)}
        </div>
        <div className="flex flex-wrap gap-3">
          <Select value={String(ano)} onValueChange={v => alterar("bf_ano", v)}><SelectTrigger aria-label="Ano de Boas Festas" className="w-28"><SelectValue /></SelectTrigger><SelectContent>{Array.from(new Set([atual, atual - 1, atual - 2, ano])).sort((a,b) => b-a).map(a => <SelectItem key={a} value={String(a)}>{a}</SelectItem>)}</SelectContent></Select>
          <div className="relative min-w-56 flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input className="pl-9" aria-label="Buscar empresa ou contrato" placeholder="Buscar empresa ou contrato..." value={busca} onChange={e => alterar("bf_busca", e.target.value)} /></div>
          <Select value={situacao} onValueChange={v => alterar("bf_situacao", v)}><SelectTrigger aria-label="Situação do envio" className="w-56"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todos">Todas as situações</SelectItem>{Object.entries(situacoesBoasFestas).map(([v,n]) => <SelectItem key={v} value={v}>{n}</SelectItem>)}</SelectContent></Select>
          <Select value={abertura} onValueChange={v => alterar("bf_abertura", v)}><SelectTrigger aria-label="Abertura do e-mail" className="w-64"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todos">Todas as aberturas</SelectItem>{["registrada", "sem_registro", "sem_rastreamento", "suspeita"].map(v => <SelectItem key={v} value={v}>{rotuloAberturaBoasFestas(v)}</SelectItem>)}</SelectContent></Select>
        </div>
        <p className="rounded-md border bg-muted/20 p-3 text-xs text-muted-foreground">A marca de abertura não comprova leitura humana: imagens bloqueadas podem impedir o registro e serviços de e-mail podem abrir imagens automaticamente. Envios anteriores sem marca aparecem como “Enviado sem rastreamento”. Horários de Manaus. Atualização a cada minuto enquanto esta aba estiver aberta.</p>
        {q.isError ? <div role="alert" className="text-sm text-destructive">Não foi possível consultar os envios. Tente “Atualizar”.</div> : <>
          <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Contrato / Empresa</TableHead><TableHead>Destinatários</TableHead><TableHead>Situação</TableHead><TableHead>Enviado em</TableHead><TableHead>Abertura</TableHead></TableRow></TableHeader><TableBody>
            {q.isLoading && <TableRow><TableCell colSpan={5} className="text-center">Carregando envios...</TableCell></TableRow>}
            {!q.isLoading && !q.data?.itens.length && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Nenhuma empresa encontrada.</TableCell></TableRow>}
            {q.data?.itens.map(i => <TableRow key={i.id}><TableCell className="min-w-60"><p className="text-xs text-primary">{i.contrato}</p><p className="font-medium">{i.empresa}</p></TableCell><TableCell className="max-w-80 break-words text-xs"><p>{i.destinatarios || "Não cadastrado"}</p>{i.cc && <p className="mt-1 text-muted-foreground">Cc: {i.cc}</p>}</TableCell><TableCell><Badge variant={i.situacao === "enviado" ? "default" : "secondary"}>{situacoesBoasFestas[i.situacao]}</Badge></TableCell><TableCell className="whitespace-nowrap text-xs">{horarioBoasFestas(i.enviado_em)}</TableCell><TableCell className="min-w-48 text-xs"><p className={i.abertura === "registrada" ? "font-medium text-primary" : "text-muted-foreground"}>{rotuloAberturaBoasFestas(i.abertura)}</p>{i.aberto_em && <p className="mt-1 text-muted-foreground">{horarioBoasFestas(i.aberto_em)} · {i.aberto_vezes ?? 0} registro(s)</p>}</TableCell></TableRow>)}
          </TableBody></Table></div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground"><p>{q.data?.total_filtrado ?? 0} empresa(s) · Página {pagina} de {paginas}</p><div className="flex gap-2"><Button variant="outline" size="sm" disabled={pagina <= 1 || q.isFetching} onClick={() => alterar("bf_pagina", String(pagina-1))}>Anterior</Button><Button variant="outline" size="sm" disabled={pagina >= paginas || q.isFetching} onClick={() => alterar("bf_pagina", String(pagina+1))}>Próxima</Button></div></div>
        </>}
      </CardContent>
    </Card>
  </div>;
}