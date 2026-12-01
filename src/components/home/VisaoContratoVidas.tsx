import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { HeartPulse, User, Users, FileText, CalendarDays, ShieldCheck, ShieldAlert, ChevronsUpDown, Check, ArrowRight, BedDouble, Building2, BarChart3, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { getToken, listVidas } from "@/lib/vidasSamelApi";
import type { Beneficiario } from "@/types/vidasSamel";
import { percentual, formatarPercentual, statusContrato, distribuicaoFaixas } from "@/lib/visao-contrato-vidas";
import { rotuloDias } from "@/lib/contrato-suspenso";

const num = (n: number | null | undefined) => (n == null ? "—" : n.toLocaleString("pt-BR"));
const dataBR = (s?: string | null) => {
  const m = s ? /^(\d{4})-(\d{2})-(\d{2})/.exec(s) : null;
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "—";
};
const dataHoraBR = (d: Date) =>
  `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()} às ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

interface Opcao { id: string; nome: string; codigo_contrato: string | null; cnpj: string | null }

function Kpi({ label, valor, icon: Icon, loading, className, children }: { label: string; valor?: string; icon: any; loading?: boolean; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("rounded-xl border border-border/60 bg-card/60 p-3 flex items-center gap-3 min-w-0", className)}>
      <div className="h-9 w-9 rounded-lg siga-home-icon flex items-center justify-center shrink-0"><Icon className="h-4 w-4" /></div>
      <div className="min-w-0">
        <div className="text-[11px] text-muted-foreground">{label}</div>
        {loading ? <Skeleton className="h-5 w-16 mt-1" /> : children ?? <div className="text-sm font-semibold text-foreground truncate" title={valor}>{valor}</div>}
      </div>
    </div>
  );
}

export function VisaoContratoVidas() {
  const [aberto, setAberto] = useState(false);
  const [selId, setSelId] = useState<string | null>(null);
  const [faixasAberto, setFaixasAberto] = useState(false);
  const temToken = !!getToken();

  const { data: opcoes = [], isLoading: carregandoLista } = useQuery({
    queryKey: ["home-visao-contratos-opcoes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("empresas").select("id, nome, codigo_contrato, cnpj").order("nome");
      if (error) throw error;
      return (data || []) as Opcao[];
    },
    staleTime: 10 * 60 * 1000,
  });
  const id = selId ?? opcoes[0]?.id ?? null;

  const { data: emp, isLoading: carregandoEmp } = useQuery({
    queryKey: ["home-visao-contrato", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("empresas")
        .select("id, nome, codigo_contrato, cnpj, plano, operadora_plano, data_implantacao, status_empresa, contrato_suspenso, data_suspensao, data_rescisao, contrato_faixa_etaria, vidas, updated_at")
        .eq("id", id!).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const contrato = emp?.codigo_contrato?.trim() || "";
  const samel = useQuery({
    queryKey: ["home-visao-samel", contrato],
    enabled: temToken && !!contrato,
    retry: 0,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const total = (r: Awaited<ReturnType<typeof listVidas>>) => r.pagination.total;
      const [t, d, enf, apt] = await Promise.all([
        listVidas({ page: 1, pageSize: 1, nr_contrato: contrato, ie_titular_dependente: "T" }),
        listVidas({ page: 1, pageSize: 1, nr_contrato: contrato, ie_titular_dependente: "D" }),
        listVidas({ page: 1, pageSize: 1, nr_contrato: contrato, ds_plano: "ENFERMARIA" }).catch(() => null),
        listVidas({ page: 1, pageSize: 1, nr_contrato: contrato, ds_plano: "APARTAMENTO" }).catch(() => null),
      ]);
      return { titulares: total(t), dependentes: total(d), enfermaria: enf ? total(enf) : 0, apartamento: apt ? total(apt) : 0 };
    },
  });

  const faixas = useQuery({
    queryKey: ["home-visao-faixas", contrato],
    enabled: faixasAberto && temToken && !!contrato,
    queryFn: async () => {
      const rows: Beneficiario[] = [];
      for (let page = 1; page <= 40; page++) {
        const r = await listVidas({ page, pageSize: 500, nr_contrato: contrato });
        rows.push(...r.data);
        if (page >= r.pagination.totalPages) break;
      }
      return distribuicaoFaixas(rows);
    },
  });

  const sel = opcoes.find((o) => o.id === id);
  const s = samel.data;
  const titulares = s?.titulares ?? null;
  const dependentes = s?.dependentes ?? null;
  const totalVidas = s ? s.titulares + s.dependentes : emp?.vidas ?? null;
  const status = emp ? statusContrato(emp) : null;
  const atualizado = s && samel.dataUpdatedAt ? new Date(samel.dataUpdatedAt) : emp?.updated_at ? new Date(emp.updated_at) : null;
  const acomodTotal = s ? s.enfermaria + s.apartamento : 0;
  const donut = s && totalVidas ? [
    { nome: "Titulares", v: s.titulares, cor: "hsl(var(--primary))" },
    { nome: "Dependentes", v: s.dependentes, cor: "hsl(var(--primary) / 0.35)" },
  ] : [];
  const loadingSamel = temToken && !!contrato && samel.isLoading;

  const rotuloOpcao = (o: Opcao) => `${o.codigo_contrato ? `Contrato ${o.codigo_contrato} — ` : ""}${o.nome}`;
  const lista = useMemo(() => opcoes.map((o) => ({ ...o, busca: `${o.nome} ${o.codigo_contrato ?? ""} ${o.cnpj ?? ""} ${(o.cnpj ?? "").replace(/\D/g, "")}` })), [opcoes]);

  if (!carregandoLista && opcoes.length === 0) return null;

  return (
    <section className="w-full flex flex-col gap-4 pt-6">
      <div className="flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-primary text-primary-foreground shadow-sm"><HeartPulse className="h-4 w-4" /></div>
            <h2 className="text-base font-bold tracking-tight text-foreground">Visão do Contrato de Vidas</h2>
          </div>
          <p className="text-xs text-muted-foreground mt-1 ml-11">Resumo, composição e status do contrato</p>
        </div>
        <Popover open={aberto} onOpenChange={setAberto}>
          <PopoverTrigger asChild>
            <Button variant="outline" role="combobox" aria-label="Selecionar contrato" className="w-full sm:w-[340px] justify-between font-normal">
              <span className="truncate">{sel ? rotuloOpcao(sel) : "Selecionar contrato"}</span>
              <ChevronsUpDown className="h-4 w-4 opacity-50 shrink-0" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[340px] p-0" align="end">
            <Command>
              <CommandInput placeholder="Empresa, contrato ou CNPJ..." />
              <CommandList>
                <CommandEmpty>Nenhum contrato encontrado.</CommandEmpty>
                <CommandGroup>
                  {lista.map((o) => (
                    <CommandItem key={o.id} value={`${o.busca} ${o.id}`} onSelect={() => { setSelId(o.id); setAberto(false); }}>
                      <Check className={cn("h-4 w-4 mr-2", o.id === id ? "opacity-100" : "opacity-0")} />
                      <span className="truncate">{rotuloOpcao(o)}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>

      <Card className="p-4 md:p-5 rounded-2xl border-border/60 siga-home-card">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {/* Resumo */}
          <div className="flex flex-col gap-3 md:col-span-2 xl:col-span-1">
            <div className="grid grid-cols-2 gap-2">
              <Kpi label="Vidas totais" icon={HeartPulse} valor={num(totalVidas)} loading={carregandoEmp || loadingSamel} className="col-span-2" />
              <Kpi label="Titulares" icon={User} valor={num(titulares)} loading={loadingSamel} />
              <Kpi label="Dependentes" icon={Users} valor={num(dependentes)} loading={loadingSamel} />
              <Kpi label="Status do contrato" icon={status?.tipo === "suspenso" ? ShieldAlert : ShieldCheck} loading={carregandoEmp}
                className={cn("col-span-2", status?.tipo === "suspenso" && (status.nivel === "critico" ? "border-destructive/60 bg-destructive/10" : "border-warning/60 bg-warning/10"))}>
                <div className={cn("text-sm font-semibold", status?.tipo === "suspenso" ? (status.nivel === "critico" ? "text-destructive" : "text-warning") : status?.tipo === "inativo" ? "text-muted-foreground" : "text-primary")}>
                  {status?.rotulo ?? "—"}
                </div>
                {status?.tipo === "suspenso" && status.dias != null && (
                  <div className={cn("text-[11px]", status.nivel === "critico" ? "text-destructive" : "text-muted-foreground")}>Suspenso há {rotuloDias(status.dias)}</div>
                )}
              </Kpi>
              <Kpi label="Plano" icon={FileText} valor={emp?.plano || emp?.operadora_plano || "—"} loading={carregandoEmp} />
              <Kpi label="Vigência" icon={CalendarDays} valor={dataBR(emp?.data_implantacao)} loading={carregandoEmp} />
            </div>
          </div>

          {/* Composição */}
          <div className="rounded-xl border border-border/60 bg-card/60 p-4 flex flex-col">
            <div className="text-sm font-semibold text-foreground mb-2">Composição de vidas</div>
            {loadingSamel ? <Skeleton className="h-36 w-full" /> : donut.length ? (
              <div className="flex items-center gap-4">
                <div className="relative h-36 w-36 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={donut} dataKey="v" innerRadius={46} outerRadius={64} stroke="none" startAngle={90} endAngle={-270}>
                        {donut.map((d) => <Cell key={d.nome} fill={d.cor} />)}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <div className="text-lg font-bold text-foreground">{num(totalVidas)}</div>
                    <div className="text-[11px] text-muted-foreground">Vidas</div>
                  </div>
                </div>
                <div className="flex flex-col gap-3 text-sm">
                  {donut.map((d) => (
                    <div key={d.nome}>
                      <div className="flex items-center gap-2 text-foreground font-medium"><span className="h-2.5 w-2.5 rounded-full" style={{ background: d.cor }} />{d.nome}</div>
                      <div className="text-xs text-muted-foreground ml-4">{formatarPercentual(percentual(d.v, totalVidas!))} • {num(d.v)}</div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <SemDados temToken={temToken} erro={!!samel.error} semContrato={!contrato} />
            )}
          </div>

          {/* Acomodação */}
          <div className="rounded-xl border border-border/60 bg-card/60 p-4 flex flex-col">
            <div className="text-sm font-semibold text-foreground mb-2">Vidas por acomodação do plano</div>
            {loadingSamel ? <Skeleton className="h-36 w-full" /> : s && acomodTotal > 0 ? (
              <div className="flex flex-col gap-3">
                {[{ n: "Enfermaria", v: s.enfermaria, i: BedDouble }, { n: "Apartamento", v: s.apartamento, i: Building2 }].map((a) => {
                  const p = percentual(a.v, acomodTotal);
                  return (
                    <div key={a.n}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 text-foreground"><a.i className="h-4 w-4 text-primary" />{a.n}</span>
                        <span className="text-foreground font-semibold">{num(a.v)} <span className="text-xs text-muted-foreground font-normal">{formatarPercentual(p)}</span></span>
                      </div>
                      <div className="h-1.5 rounded-full bg-muted mt-1.5 overflow-hidden"><div className="h-full bg-primary rounded-full" style={{ width: `${p ?? 0}%` }} /></div>
                    </div>
                  );
                })}
              </div>
            ) : s ? (
              <p className="text-xs text-muted-foreground">O sistema não informa a acomodação das vidas deste contrato.</p>
            ) : (
              <SemDados temToken={temToken} erro={!!samel.error} semContrato={!contrato} />
            )}
            {emp?.contrato_faixa_etaria && (
              <Button variant="outline" size="sm" className="mt-auto pt-2 gap-1.5 self-start" style={{ marginTop: "1rem" }} onClick={() => setFaixasAberto(true)}>
                <BarChart3 className="h-4 w-4" /> Ver distribuição por faixa etária
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-border/50">
          <span className="text-[11px] text-muted-foreground">{atualizado ? `Última atualização: ${dataHoraBR(atualizado)}` : ""}</span>
          {emp && (
            <Link to={`/empresas?ver=${emp.id}`} className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1">
              Ver detalhes <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </Card>

      <Dialog open={faixasAberto} onOpenChange={setFaixasAberto}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Distribuição por faixa etária</DialogTitle>
            <DialogDescription>{sel ? rotuloOpcao(sel) : ""}</DialogDescription>
          </DialogHeader>
          {!temToken ? <SemDados temToken={false} erro={false} semContrato={false} /> : faixas.isLoading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-6 justify-center"><Loader2 className="h-4 w-4 animate-spin" /> Carregando vidas do contrato...</div>
          ) : faixas.error ? <p className="text-sm text-destructive">Não foi possível carregar as vidas agora.</p> : (
            <div className="flex flex-col gap-2 max-h-[60vh] overflow-auto">
              {(faixas.data || []).map((f) => {
                const tot = (faixas.data || []).reduce((a, b) => a + b.qtd, 0);
                const p = percentual(f.qtd, tot);
                return (
                  <div key={f.faixa}>
                    <div className="flex justify-between text-sm"><span className={f.faixa === "Não informado" ? "text-muted-foreground" : "text-foreground"}>{f.faixa}</span><span className="font-medium">{num(f.qtd)} <span className="text-xs text-muted-foreground">{formatarPercentual(p)}</span></span></div>
                    <div className="h-1.5 rounded-full bg-muted mt-1 overflow-hidden"><div className={cn("h-full rounded-full", f.faixa === "Não informado" ? "bg-muted-foreground/50" : "bg-primary")} style={{ width: `${p ?? 0}%` }} /></div>
                  </div>
                );
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function SemDados({ temToken, erro, semContrato }: { temToken: boolean; erro: boolean; semContrato: boolean }) {
  if (semContrato) return <p className="text-xs text-muted-foreground">Este cadastro não tem número de contrato.</p>;
  if (!temToken) return (
    <p className="text-xs text-muted-foreground">Para ver estes dados, entre uma vez em <Link to="/vidas-samel" className="text-primary hover:underline">Vidas Samel</Link>.</p>
  );
  if (erro) return <p className="text-xs text-muted-foreground">Não foi possível consultar as vidas agora.</p>;
  return <p className="text-xs text-muted-foreground">Sem vidas informadas.</p>;
}
