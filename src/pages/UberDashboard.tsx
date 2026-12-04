import { Fragment, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import * as XLSX from "xlsx";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  ArrowLeft, Car, DollarSign, TrendingUp, Ban, Users, Plus, Download, Moon, Sun, Sunset, Sunrise,
  Receipt, Building2, Route, AlertTriangle, Trophy, CalendarDays, Scale, ArrowUpRight, ArrowDownRight, X, Star, MoonStar, Clock, Inbox,
} from "lucide-react";
import { useUberCorridas, type UberCorrida } from "@/hooks/useUberCorridas";
import { CorridaDialog } from "@/components/uber/CorridaDialog";
import { AlertasSecao } from "@/components/uber/AlertasSecao";
import { useUberAlertasConfig } from "@/hooks/useUberAlertasConfig";
import { useFeriados } from "@/hooks/useFeriados";
import { ALERTAS_PADRAO, calcularAlertas, ehNoturnoCfg, horaNoturna } from "@/lib/uber-alertas";
import { useAuth } from "@/hooks/useAuth";
import { RESPONSAVEIS_UBER } from "@/lib/uber-business-csv";
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart,
} from "recharts";
import {
  DIAS_SEMANA, NAO_INFORMADO, PERIODOS, SEM_SERVICO, agrupar, colabDe, contaNoPainel, diaSemanaDe,
  horaDe, liquido, mesesDoIntervalo, rankingResponsaveis, respDe, type OrdemRanking, noPeriodo, passaFacetas, periodoAnterior, periodoDe, reembolsoDe, servicoDe, statusCorrida, totais,
  type FiltrosDash, type PeriodoKey,
} from "@/lib/uber-dashboard";

const MOTIVOS = [
  "Plantão de Atendimento", "Envio de Material", "Técnica Honda", "Coleta de Preventivo",
  "Coleta de PSA", "Ação de Saúde", "Palestra", "Coleta de sangue", "Taxa cancelamento",
  "Implantação", "Treinamento Portal", "Integração", "Gravação da Palestra",
];
const TIPOS = ["Ida", "Volta", "Ida e Volta"];
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

const fmtMoney = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const fmtNum = (v: number) => v.toLocaleString("pt-BR");
const fmtPct = (v: number) => `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const brData = (s: string) => { const [y, m, d] = s.split("-"); return `${d}/${m}/${y}`; };
const verde = (a: number) => `hsl(var(--primary) / ${a})`;
const COR_SERIE = ["hsl(var(--primary))", "hsl(var(--bi-acento))", "hsl(var(--bi-terciaria))", "hsl(var(--primary) / 0.6)", "hsl(var(--bi-acento) / 0.6)", "hsl(var(--bi-terciaria) / 0.6)"];
const CINZA = "hsl(var(--muted-foreground) / 0.45)";
const PERIODO_ICON: Record<PeriodoKey, any> = { madrugada: Moon, manha: Sunrise, tarde: Sun, noite: Sunset };
const PERIODO_TOM: Record<PeriodoKey, number> = { madrugada: 0.55, manha: 0.3, tarde: 0.42, noite: 0.55 };
const pctDelta = (a: number, b: number) => (b === 0 ? (a === 0 ? 0 : null) : ((a - b) / b) * 100);

type Facet = Exclude<keyof FiltrosDash, "de" | "ate">;

function atalhos(hoje: Date) {
  const y = hoje.getFullYear(), m = hoje.getMonth();
  const menos = (n: number) => ymd(new Date(y, m, hoje.getDate() - n));
  return [
    { label: "Este mês", de: ymd(new Date(y, m, 1)), ate: ymd(hoje) },
    { label: "Mês anterior", de: ymd(new Date(y, m - 1, 1)), ate: ymd(new Date(y, m, 0)) },
    { label: "Últimos 30 dias", de: menos(29), ate: ymd(hoje) },
    { label: "Este ano", de: ymd(new Date(y, 0, 1)), ate: ymd(hoje) },
  ];
}

export default function UberDashboard() {
  const { isAdmin, isExecutivo } = useAuth();
  const canManageCorridas = isAdmin || isExecutivo;
  const { data: corridas = [], isLoading } = useUberCorridas();

  const hoje = useMemo(() => new Date(), []);
  const presets = useMemo(() => atalhos(hoje), [hoje]);
  const [f, setF] = useState<FiltrosDash>({ de: presets[0].de, ate: presets[0].ate });
  const [incluirPend, setIncluirPend] = useState(false);
  const [novaOpen, setNovaOpen] = useState(false);
  const [editCorrida, setEditCorrida] = useState<UberCorrida | null>(null);
  const [rotaSel, setRotaSel] = useState<string | null>(null);
  const [ordemResp, setOrdemResp] = useState<OrdemRanking>("maior_valor");
  const { data: cfgData } = useUberAlertasConfig();
  const cfg = cfgData ?? ALERTAS_PADRAO;
  const { data: feriados = [] } = useFeriados();

  const setFacet = (k: Facet, v: any) => setF((p) => ({ ...p, [k]: v === "all" ? undefined : v }));
  const toggleFacet = (k: Facet, v: any) => setF((p) => ({ ...p, [k]: p[k] === v ? undefined : v }));
  const limpar = () => setF({ de: presets[0].de, ate: presets[0].ate });

  const listas = useMemo(() => ({
    empresas: [...new Set(corridas.map((c) => c.empresa).filter(Boolean))].sort() as string[],
    colabs: [...new Set(corridas.map(colabDe))].filter((n) => n !== NAO_INFORMADO).sort(),
    responsaveis: [...RESPONSAVEIS_UBER, ...[...new Set(corridas.map(respDe))].filter((n) => n !== NAO_INFORMADO && !RESPONSAVEIS_UBER.includes(n)).sort(), NAO_INFORMADO],
    anos: [...new Set([hoje.getFullYear(), ...corridas.map((c) => Number(c.data.slice(0, 4)))])].filter(Boolean).sort((a, b) => b - a),
    servicos: [...new Set(corridas.map((c) => c.servico_uber?.trim()).filter(Boolean))].sort() as string[],
  }), [corridas]);

  // Base sets
  const facetadas = useMemo(() => corridas.filter((c) => passaFacetas(c, f)), [corridas, f]);
  const noPer = useMemo(() => facetadas.filter((c) => noPeriodo(c, f.de, f.ate)), [facetadas, f.de, f.ate]);
  const painel = useMemo(() => noPer.filter((c) => contaNoPainel(c, incluirPend)), [noPer, incluirPend]);
  const pendentes = useMemo(() => noPer.filter((c) => statusCorrida(c) === "pendente"), [noPer]);
  const pendTot = useMemo(() => totais(pendentes), [pendentes]);

  const kpis = useMemo(() => {
    const ant = periodoAnterior(f.de, f.ate);
    const antRows = facetadas.filter((c) => noPeriodo(c, ant.de, ant.ate));
    const a = totais(painel), b = totais(antRows.filter((c) => contaNoPainel(c, incluirPend)));
    const canc = noPer.filter((c) => c.cancelada).length;
    const cancAnt = antRows.filter((c) => c.cancelada).length;
    return {
      ...a, ant: b, cancel: canc, antLabel: `${brData(ant.de)} a ${brData(ant.ate)}`,
      dQtd: pctDelta(a.qtd, b.qtd), dLiq: pctDelta(a.liq, b.liq), dTicket: pctDelta(a.ticket, b.ticket),
      dReemb: pctDelta(a.reemb, b.reemb), dCancel: pctDelta(canc, cancAnt),
      cancelPct: noPer.length ? (canc / noPer.length) * 100 : 0,
    };
  }, [painel, facetadas, noPer, f.de, f.ate, incluirPend]);

  const colabs = useMemo(() => agrupar(painel, colabDe), [painel]);
  const ranking = useMemo(() => rankingResponsaveis(painel, ordemResp), [painel, ordemResp]);
  const empresas = useMemo(() => agrupar(painel, (c) => c.empresa || NAO_INFORMADO), [painel]);
  const motivos = useMemo(() => agrupar(painel, (c) => c.motivo || NAO_INFORMADO), [painel]);
  const servicos = useMemo(() => agrupar(painel, servicoDe, [SEM_SERVICO]), [painel]);

  const destaque = colabs.find((c) => !c.naoInformado) ?? null;
  const noturnas = useMemo(() => {
    const rows = painel.filter((c) => ehNoturnoCfg(c.horario, cfg));
    return totais(rows);
  }, [painel, cfg]);

  const alertas = useMemo(() => {
    const hist = corridas.filter((c) => !c.cancelada);
    const per = hist.filter((c) => noPeriodo(c, f.de, f.ate) && (!f.empresa || (c.empresa || NAO_INFORMADO) === f.empresa) && (!f.colab || colabDe(c) === f.colab));
    return calcularAlertas(hist, per, cfg, feriados.map((x) => ({ data: x.data, nome: x.nome })));
  }, [corridas, f.de, f.ate, f.empresa, f.colab, cfg, feriados]);
  const rotaTop = alertas.repetidas[0] ?? null;
  const irAlertas = () => document.getElementById("alertas-uber")?.scrollIntoView({ behavior: "smooth" });
  const fimNoturno = (() => { const [h, m] = cfg.noturno_fim.split(":").map(Number); const t = (h * 60 + (m || 0) + 1439) % 1440; return `${String(Math.floor(t / 60)).padStart(2, "0")}h${String(t % 60).padStart(2, "0")}`; })();
  const iniNoturno = cfg.noturno_inicio.replace(":", "h");

  const comHora = useMemo(() => painel.filter((c) => horaDe(c.horario) !== null), [painel]);
  const semHora = painel.length - comHora.length;

  const heat = useMemo(() => {
    const g = DIAS_SEMANA.map(() => Array(24).fill(0) as number[]);
    comHora.forEach((c) => { g[diaSemanaDe(c.data)][horaDe(c.horario)!] += 1; });
    let pico = { d: 0, h: 0, n: 0 };
    g.forEach((row, d) => row.forEach((n, h) => { if (n > pico.n) pico = { d, h, n }; }));
    return { g, pico };
  }, [comHora]);

  const porPeriodo = useMemo(() => {
    const tot = comHora.length;
    return PERIODOS.map((p) => {
      const qtd = comHora.filter((c) => periodoDe(horaDe(c.horario)) === p.key).length;
      return { ...p, qtd, pct: tot ? (qtd / tot) * 100 : 0 };
    });
  }, [comHora]);

  const porHora = useMemo(() => Array.from({ length: 24 }, (_, h) => {
    const rows = comHora.filter((c) => horaDe(c.horario) === h);
    return { h, label: `${h}h`, qtd: rows.length, valor: rows.reduce((s, c) => s + liquido(c), 0), periodo: periodoDe(h)!, noturna: horaNoturna(h, cfg) };
  }), [comHora, cfg]);

  const mensal = useMemo(() => {
    const yms = mesesDoIntervalo(f.de || f.ate || ymd(hoje), f.ate || ymd(hoje));
    const deYm = (f.de || "").slice(0, 7), ateYm = (f.ate || "").slice(0, 7);
    const hojeYm = ymd(hoje).slice(0, 7);
    const arr = yms.map((ym) => {
      const [y, m] = ym.split("-").map(Number);
      return { ym, y, m: m - 1, label: `${MESES[m - 1]}/${String(y).slice(2)}`, qtd: 0, valor: 0, atual: ym === hojeYm, noFiltro: (!deYm || ym >= deYm) && (!ateYm || ym <= ateYm) };
    });
    // Months inside the selected range respect its exact start/end days; earlier context months are whole.
    facetadas.filter((c) => contaNoPainel(c, incluirPend)).forEach((c) => {
      const b = arr.find((x) => x.ym === c.data.slice(0, 7));
      if (!b) return;
      if (b.noFiltro && !noPeriodo(c, f.de, f.ate)) return;
      b.qtd += 1; b.valor += liquido(c);
    });
    return arr.map((b, i) => ({ ...b, dValor: i ? pctDelta(b.valor, arr[i - 1].valor) : null, dQtd: i ? pctDelta(b.qtd, arr[i - 1].qtd) : null }));
  }, [facetadas, incluirPend, hoje, f.de, f.ate]);

  const historico = useMemo(() => [...painel].sort((a, b) =>
    a.data === b.data ? (b.horario ?? "").localeCompare(a.horario ?? "") : b.data.localeCompare(a.data)).slice(0, 30), [painel]);

  const exportar = () => {
    const rows = painel.map((c) => ({
      Data: brData(c.data), Horário: c.horario ?? "", Colaborador: c.colaborador, Empresa: c.empresa ?? "",
      Origem: c.origem ?? "", Destino: c.destino ?? "", Motivo: c.motivo ?? "", Tipo: c.tipo ?? "",
      "Tipo de serviço (Uber)": c.servico_uber ?? "", "Valor (R$)": Number(c.valor || 0), "Reembolso (R$)": reembolsoDe(c),
      Pagamento: c.forma_pagamento ?? "", Responsável: respDe(c), "Criado por": c.criado_por ?? "",
      Status: statusCorrida(c) === "pendente" ? "Pendente" : "Ativa",
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Corridas");
    XLSX.writeFile(wb, `uber-corporativo-${ymd(new Date())}.xlsx`);
  };

  const presetAtivo = presets.find((p) => p.de === f.de && p.ate === f.ate)?.label;
  const chips: { label: string; onRemove: () => void }[] = [];
  const add = (k: Facet, label: string) => f[k] !== undefined && chips.push({ label, onRemove: () => setFacet(k, "all") });
  add("colab", `Colaborador: ${f.colab}`); add("motivo", `Motivo: ${f.motivo}`); add("tipo", `Tipo: ${f.tipo}`);
  add("empresa", `Empresa: ${f.empresa}`); add("responsavel", `Responsável: ${f.responsavel}`); add("servico", `Serviço: ${f.servico}`);
  add("periodo", `Período: ${PERIODOS.find((p) => p.key === f.periodo)?.label}`);
  add("dia", `Dia: ${f.dia !== undefined ? DIAS_SEMANA[f.dia] : ""}`); add("hora", `Hora: ${f.hora}h`);
  if (!presetAtivo) chips.unshift({ label: `Período: ${f.de ? brData(f.de) : "…"} a ${f.ate ? brData(f.ate) : "…"}`, onRemove: () => setF((p) => ({ ...p, de: presets[0].de, ate: presets[0].ate })) });

  const totalServ = servicos.reduce((s, x) => s + x.valor, 0);
  const maxHeat = Math.max(1, heat.pico.n);

  return (
    <TooltipProvider delayDuration={100}>
    <div className="uber-bi container mx-auto p-4 lg:p-6 space-y-5 animate-fade-in">
      {/* Cabeçalho */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="sm"><Link to="/uber"><ArrowLeft className="h-4 w-4 mr-1" />Voltar</Link></Button>
          <div className="h-11 w-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center"><Car className="h-6 w-6" /></div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Gestão de Mobilidade</div>
            <h1 className="text-2xl font-bold leading-tight">Uber Corporativo</h1>
            <p className="text-xs text-muted-foreground tabular-nums">{f.de && brData(f.de)} a {f.ate && brData(f.ate)}</p>
          </div>
        </div>
        <div className="flex gap-2 items-center">
          {!isLoading && <button onClick={irAlertas} className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-400 hover:bg-amber-500/20">
            <AlertTriangle className="h-3.5 w-3.5" />{fmtNum(alertas.corridas.length)} corridas com alerta</button>}
          <Button variant="outline" size="sm" onClick={exportar}><Download className="h-4 w-4 mr-1" />Exportar</Button>
          <Button asChild variant="outline" size="sm"><Link to="/uber"><Users className="h-4 w-4 mr-1" />Corridas</Link></Button>
          {canManageCorridas && <Button size="sm" onClick={() => setNovaOpen(true)}><Plus className="h-4 w-4 mr-1" />Nova corrida</Button>}
        </div>
      </div>

      {/* Filtros */}
      <Card className="sticky top-16 z-20 p-3 space-y-3 backdrop-blur bg-card/95 border-border/60 shadow-sm rounded-2xl">
        <div className="flex flex-wrap gap-1.5 items-center">
          <MesAno de={f.de} ate={f.ate} anos={listas.anos} onPick={(de, ate) => setF((x) => ({ ...x, de, ate }))} />
          <span className="h-5 w-px bg-border mx-1" />
          {presets.map((p) => (
            <Button key={p.label} size="sm" variant={presetAtivo === p.label ? "default" : "outline"} className="h-7 rounded-full text-xs"
              onClick={() => setF((x) => ({ ...x, de: p.de, ate: p.ate }))}>{p.label}</Button>
          ))}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-12 gap-2 items-end">
          <div className="lg:col-span-1"><Lbl>De</Lbl><DataInput aria-label="Data inicial" value={f.de} onChange={(v) => setF((p) => ({ ...p, de: v }))} /></div>
          <div className="lg:col-span-1"><Lbl>Até</Lbl><DataInput aria-label="Data final" value={f.ate} onChange={(v) => setF((p) => ({ ...p, ate: v }))} /></div>
          <Filtro className="lg:col-span-2" label="Colaborador" value={f.colab} onChange={(v) => setFacet("colab", v)} options={listas.colabs} />
          <Filtro className="lg:col-span-2" label="Motivo" value={f.motivo} onChange={(v) => setFacet("motivo", v)} options={MOTIVOS} />
          <Filtro className="lg:col-span-1" label="Tipo" value={f.tipo} onChange={(v) => setFacet("tipo", v)} options={TIPOS} />
          <Filtro className="lg:col-span-1" label="Serviço" value={f.servico} onChange={(v) => setFacet("servico", v)} options={[...listas.servicos, SEM_SERVICO]} />
          <Filtro className="lg:col-span-2" label="Empresa" value={f.empresa} onChange={(v) => setFacet("empresa", v)} options={listas.empresas} todas />
          <Filtro className="lg:col-span-1" label="Responsável" value={f.responsavel} onChange={(v) => setFacet("responsavel", v)} options={listas.responsaveis} />
          <Button variant="outline" size="sm" className="lg:col-span-1" onClick={limpar}>Limpar filtros</Button>
        </div>
        {chips.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {chips.map((c) => (
              <Badge key={c.label} variant="secondary" className="gap-1 pr-1 rounded-full">
                {c.label}
                <button aria-label={`Remover ${c.label}`} onClick={c.onRemove} className="rounded-full hover:bg-background/60 p-0.5"><X className="h-3 w-3" /></button>
              </Badge>
            ))}
          </div>
        )}
      </Card>

      {/* Faixa de pendentes */}
      {!isLoading && pendTot.qtd > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-2 text-sm">
          <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <span className="tabular-nums">
            <b>{fmtNum(pendTot.qtd)}</b> corridas pendentes ({fmtMoney(pendTot.liq)}) {incluirPend ? "incluídas neste painel" : "fora deste painel"}
          </span>
          <label className="flex items-center gap-2 text-xs ml-auto">Incluir <Switch checked={incluirPend} onCheckedChange={setIncluirPend} /></label>
          <Link className="text-xs font-semibold text-primary hover:underline" to={`/uber?status=pendente&de=${f.de}&ate=${f.ate}`}>Ver pendentes</Link>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4"><Skeleton className="h-36 rounded-2xl" /><Skeleton className="h-36 rounded-2xl" /></div>
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            <Kpi icon={Car} label="Corridas" value={fmtNum(kpis.qtd)} sub={incluirPend ? "ativas + pendentes" : "ativas"} delta={kpis.dQtd} ant={kpis.antLabel} />
            <Kpi icon={DollarSign} label="Gasto líquido" value={fmtMoney(kpis.liq)} sub="após reembolsos" delta={kpis.dLiq} ant={kpis.antLabel} custo />
            <Kpi icon={TrendingUp} label="Ticket médio" value={fmtMoney(kpis.ticket)} sub="por corrida" delta={kpis.dTicket} ant={kpis.antLabel} custo />
            <Kpi icon={Receipt} label="Reembolsos" value={fmtMoney(kpis.reemb)} sub={`${fmtPct(kpis.bruto ? (kpis.reemb / kpis.bruto) * 100 : 0)} sobre bruto`} delta={kpis.dReemb} ant={kpis.antLabel} />
            <Kpi icon={Ban} label="Canceladas" value={fmtNum(kpis.cancel)} sub={`${fmtPct(kpis.cancelPct)} do total`} delta={kpis.dCancel} ant={kpis.antLabel} />
          </div>

          {/* Comparativo + Ranking por responsável */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Bloco className="lg:col-span-5" titulo="Comparativo entre períodos" sub={`${brData(f.de)} a ${brData(f.ate)} x ${kpis.antLabel}`} icon={Scale}>
              <div className="space-y-4">
                <Comparativo label="Valor total gasto" atual={kpis.liq} anterior={kpis.ant.liq} fmt={fmtMoney} custo />
                <Comparativo label="Quantidade de corridas" atual={kpis.qtd} anterior={kpis.ant.qtd} fmt={fmtNum} />
              </div>
            </Bloco>
            <Bloco className="lg:col-span-7" titulo="Ranking por responsável" sub="Corridas, gasto e participação no total filtrado · clique para filtrar" icon={Trophy}
              acao={<Select value={ordemResp} onValueChange={(v) => setOrdemResp(v as OrdemRanking)}>
                <SelectTrigger className="h-8 w-[170px] text-xs" aria-label="Ordenar ranking"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="maior_valor">Maior valor gasto</SelectItem><SelectItem value="maior_qtd">Maior quantidade</SelectItem><SelectItem value="menor_valor">Menor valor gasto</SelectItem></SelectContent>
              </Select>}>
              <RankingResp linhas={ranking} sel={f.responsavel} onPick={(n) => toggleFacet("responsavel", n)} />
            </Bloco>
          </div>

          {/* Participação por responsável */}
          <Bloco titulo="Participação por responsável" sub="Quanto cada responsável representa do gasto total · clique para filtrar">
            {ranking.length === 0 ? <Vazio texto="Sem corridas no período" /> : (
              <ResponsiveContainer width="100%" height={Math.max(160, ranking.length * 44)}>
                <BarChart data={ranking} layout="vertical" margin={{ top: 4, right: 120, left: 8, bottom: 4 }}
                  onClick={(e: any) => { const p = e?.activePayload?.[0]?.payload; if (p) toggleFacet("responsavel", p.nome); }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="nome" width={140} tick={{ fontSize: 12, fill: "hsl(var(--foreground))" }} axisLine={false} tickLine={false} />
                  <RTooltip cursor={{ fill: "hsl(var(--muted) / 0.4)" }} content={<RespTip />} />
                  <Bar dataKey="valor" radius={[0, 6, 6, 0]} className="cursor-pointer" barSize={22}
                    label={{ position: "right", fontSize: 11, fill: "hsl(var(--foreground))", formatter: (v: number) => fmtMoney(v) } as any}>
                    {ranking.map((r, i) => <Cell key={r.nome} fill={r.naoInformado ? CINZA : COR_SERIE[i % COR_SERIE.length]} stroke={f.responsavel === r.nome ? "hsl(var(--foreground))" : undefined} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </Bloco>

          {/* Destaques */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Destaque icon={Star} titulo="Colaborador em destaque" valor={destaque ? fmtMoney(destaque.valor) : "—"}
              nome={destaque?.nome} onNome={destaque ? () => toggleFacet("colab", destaque.nome) : undefined}
              detalhe={destaque ? `${fmtNum(destaque.qtd)} corridas` : "Nenhum colaborador no período"}
              pct={destaque && kpis.liq ? (destaque.valor / kpis.liq) * 100 : undefined} />
            <Destaque icon={MoonStar} titulo={`Corridas noturnas · ${iniNoturno}–${fimNoturno}`} valor={fmtNum(noturnas.qtd)}
              detalhe={noturnas.qtd ? fmtMoney(noturnas.liq) : "Nenhuma no período"}
              pct={kpis.liq && noturnas.qtd ? (noturnas.liq / kpis.liq) * 100 : undefined} />
            <Destaque icon={Route} titulo="Rota recorrente" valor={rotaTop ? `${fmtNum(rotaTop.qtd)}x` : "—"} atencao={!!rotaTop}
              nome={rotaTop?.rotulo} detalhe={rotaTop ? fmtMoney(rotaTop.valor) : "Nenhuma rota recorrente"}
              onDetalhe={rotaTop ? () => { setRotaSel(rotaTop.chave); irAlertas(); } : undefined} />
          </div>

          <AlertasSecao alertas={alertas.corridas} repetidas={alertas.repetidas} config={cfg} rotaSel={rotaSel} onRotaSel={setRotaSel} onAbrir={setEditCorrida} />

          {/* a + b */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Bloco className="lg:col-span-8" titulo="Mapa de calor" sub="Corridas por dia da semana e hora — clique para filtrar"
              nota={semHora > 0 ? `${fmtNum(semHora)} corridas sem horário não aparecem neste gráfico` : undefined}>
              {comHora.length === 0 ? <Vazio texto="Sem corridas com horário no período" /> : (
                <>
                  <div className="overflow-x-auto">
                    <div className="min-w-[760px]">
                      <div className="grid gap-[2px]" style={{ gridTemplateColumns: "36px repeat(24, minmax(0,1fr)) 44px" }}>
                        <div />
                        {Array.from({ length: 24 }, (_, h) => (
                          <div key={h} className={`text-[9px] text-center text-muted-foreground tabular-nums rounded-sm ${horaNoturna(h, cfg) ? "bg-muted" : ""}`}>{h}</div>
                        ))}
                        <div className="text-[9px] text-right text-muted-foreground">Total</div>
                        {heat.g.map((row, d) => (
                          <Fragment key={d}>
                            <div key={`l${d}`} className="text-[10px] text-muted-foreground font-medium self-center">{DIAS_SEMANA[d]}</div>
                            {row.map((n, h) => {
                              const sel = f.dia === d && f.hora === h;
                              return (
                                <Tooltip key={`${d}-${h}`}>
                                  <TooltipTrigger asChild>
                                    <button
                                      onClick={() => setF((p) => (p.dia === d && p.hora === h ? { ...p, dia: undefined, hora: undefined } : { ...p, dia: d, hora: h }))}
                                      className={`h-7 rounded-[4px] text-[9px] tabular-nums transition-transform hover:scale-110 ${sel ? "ring-2 ring-foreground" : ""} ${n / maxHeat > 0.55 ? "text-primary-foreground" : "text-foreground"}`}
                                      style={{ background: n ? verde(0.12 + 0.88 * (n / maxHeat)) : "hsl(var(--muted) / 0.5)" }}
                                    >{n || ""}</button>
                                  </TooltipTrigger>
                                  <TooltipContent>{DIAS_SEMANA[d]}, {h}h: {fmtNum(n)} corridas</TooltipContent>
                                </Tooltip>
                              );
                            })}
                            <div key={`t${d}`} className="text-[10px] text-right font-semibold tabular-nums self-center">{fmtNum(row.reduce((s, n) => s + n, 0))}</div>
                          </Fragment>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 text-xs text-muted-foreground">Pico: <b className="text-foreground">{DIAS_SEMANA[heat.pico.d]}, {heat.pico.h}h, {fmtNum(heat.pico.n)} corridas</b> · sombreado no cabeçalho = horário noturno</div>
                </>
              )}
            </Bloco>
            <Bloco className="lg:col-span-4" titulo="Corridas por período do dia" sub="Clique para filtrar">
              <div className="grid grid-cols-2 gap-3">
                {porPeriodo.map((p) => {
                  const Icon = PERIODO_ICON[p.key];
                  const sel = f.periodo === p.key;
                  return (
                    <button key={p.key} onClick={() => toggleFacet("periodo", p.key)}
                      className={`text-left rounded-xl border p-3 transition-colors hover:bg-muted/40 ${sel ? "border-primary bg-primary/5" : "border-border/60"}`}>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Icon className="h-4 w-4 text-primary" />{p.label}</div>
                      <div className="text-[10px] text-muted-foreground">{p.range}</div>
                      <div className="mt-1 text-2xl font-bold tabular-nums">{fmtNum(p.qtd)}</div>
                      <div className="text-[11px] text-muted-foreground tabular-nums">{fmtPct(p.pct)} do total</div>
                      <div className="mt-2 h-1.5 rounded-full bg-muted overflow-hidden"><div className="h-full bg-primary transition-all duration-500" style={{ width: `${p.pct}%` }} /></div>
                    </button>
                  );
                })}
              </div>
            </Bloco>
          </div>

          {/* c + d */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Bloco className="lg:col-span-8" titulo="Evolução mensal" sub="Meses do período filtrado · tom claro = meses anteriores para comparação · clique no mês para filtrar">
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {([["valor", "Gastos", (v: number) => `R$ ${v >= 1000 ? `${Math.round(v / 1000)} mil` : Math.round(v)}`], ["qtd", "Corridas", (v: number) => fmtNum(v)]] as const).map(([chave, nome, fmt]) => (
                  <div key={chave} className="min-w-0">
                    <div className="text-xs font-semibold mb-1">{nome}</div>
                    <ResponsiveContainer width="100%" height={230}>
                      <ComposedChart data={mensal} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                        onClick={(e: any) => { const m = e?.activePayload?.[0]?.payload; if (m) setF((p) => ({ ...p, de: ymd(new Date(m.y, m.m, 1)), ate: ymd(new Date(m.y, m.m + 1, 0)) })); }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                        <XAxis dataKey="label" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={fmt as any} width={chave === "valor" ? 62 : 32} allowDecimals={false} />
                        <RTooltip cursor={{ fill: "hsl(var(--muted) / 0.4)" }} content={<MesTip />} />
                        <Bar dataKey={chave} radius={[6, 6, 0, 0]} className="cursor-pointer">
                          {mensal.map((m) => <Cell key={m.ym} fill={m.noFiltro ? verde(0.9) : verde(0.3)} />)}
                        </Bar>
                        <Line type="monotone" dataKey={chave} stroke="hsl(var(--bi-acento))" strokeWidth={2} dot={{ r: 2.5 }} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                ))}
              </div>
            </Bloco>
            <Bloco className="lg:col-span-4" titulo="Gasto por tipo de viagem" sub="Tipo de serviço Uber · clique para filtrar">
              {servicos.length === 0 ? <Vazio texto="Sem corridas no período" /> : (
                <>
                  <div className="relative h-[180px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={servicos} dataKey="valor" nameKey="nome" innerRadius={55} outerRadius={82} paddingAngle={2} stroke="none"
                          onClick={(d: any) => toggleFacet("servico", d.nome)} className="cursor-pointer">
                          {servicos.map((s, i) => <Cell key={s.nome} fill={s.naoInformado ? CINZA : verde(Math.max(0.25, 1 - i * 0.14))} />)}
                        </Pie>
                        <RTooltip formatter={(v: any, n: any) => [fmtMoney(Number(v)), n]} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <div className="text-[10px] text-muted-foreground">Total</div>
                      <div className="text-sm font-bold tabular-nums">{fmtMoney(totalServ)}</div>
                    </div>
                  </div>
                  <div className="space-y-1 mt-2">
                    {servicos.map((s, i) => (
                      <button key={s.nome} onClick={() => toggleFacet("servico", s.nome)}
                        className={`w-full flex items-center gap-2 text-xs rounded-md px-1.5 py-1 hover:bg-muted/50 ${f.servico === s.nome ? "bg-primary/10" : ""}`}>
                        <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ background: s.naoInformado ? CINZA : verde(Math.max(0.25, 1 - i * 0.14)) }} />
                        <span className={`truncate ${s.naoInformado ? "text-muted-foreground" : ""}`}>{s.nome}</span>
                        <span className="ml-auto tabular-nums whitespace-nowrap">{fmtMoney(s.valor)} · {fmtNum(s.qtd)} · <span className="text-muted-foreground">{fmtPct(totalServ ? (s.valor / totalServ) * 100 : 0)}</span></span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </Bloco>
          </div>

          {/* e + f */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Bloco className="lg:col-span-7" titulo="Viagens por hora" sub={`0h a 23h · tom escuro = noturno (${iniNoturno}–${fimNoturno}) · clique para filtrar`}
              nota={semHora > 0 ? `${fmtNum(semHora)} corridas sem horário não aparecem neste gráfico` : undefined}>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={porHora} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} onClick={(e: any) => { const p = e?.activePayload?.[0]?.payload; if (p) toggleFacet("hora", p.h); }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} interval={1} />
                  <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <RTooltip cursor={{ fill: "hsl(var(--muted) / 0.4)" }} formatter={(v: any) => [fmtNum(Number(v)), "Corridas"]} />
                  <Bar dataKey="qtd" radius={[4, 4, 0, 0]} className="cursor-pointer">
                    {porHora.map((p) => <Cell key={p.h} fill={p.noturna ? verde(1) : verde(PERIODO_TOM[p.periodo])} stroke={f.hora === p.h ? "hsl(var(--foreground))" : undefined} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Bloco>
            <Bloco className="lg:col-span-5" titulo="Ranking de empresas atendidas" sub="Top 10 por gasto líquido · clique para filtrar" icon={Building2}>
              <Ranking linhas={empresas.slice(0, 10)} sel={f.empresa} onPick={(n) => toggleFacet("empresa", n)} />
            </Bloco>
          </div>

          {/* g */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Bloco className="lg:col-span-6" titulo="Principais colaboradores" sub="Top 10 por gasto líquido · clique para filtrar" icon={Users}>
              <Ranking linhas={colabs.slice(0, 10)} sel={f.colab} onPick={(n) => toggleFacet("colab", n)} />
            </Bloco>
            <Bloco className="lg:col-span-6" titulo="Distribuição por motivo" sub="Gasto líquido e nº de corridas · clique para filtrar">
              <Ranking linhas={motivos} sel={f.motivo} onPick={(n) => toggleFacet("motivo", n)} />
            </Bloco>
          </div>

          {/* h */}
          <Card className="p-0 overflow-hidden rounded-2xl border-border/60 shadow-sm">
            <div className="p-5 pb-3">
              <div className="text-sm font-semibold">Histórico recente</div>
              <div className="text-xs text-muted-foreground">Últimas 30 corridas do período filtrado</div>
            </div>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Data</TableHead><TableHead>Hora</TableHead><TableHead>Colaborador</TableHead><TableHead>Empresa</TableHead>
                  <TableHead>Trajeto</TableHead><TableHead>Motivo</TableHead><TableHead>Tipo</TableHead><TableHead>Serviço</TableHead>
                  <TableHead className="text-right">Valor</TableHead><TableHead className="text-right">Reembolso</TableHead><TableHead>Pagamento</TableHead><TableHead>Status</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {historico.length === 0 && <TableRow><TableCell colSpan={12} className="py-8"><Vazio texto="Nenhuma corrida no período" /></TableCell></TableRow>}
                  {historico.map((c) => {
                    const r = reembolsoDe(c);
                    return (
                      <TableRow key={c.id}>
                        <TableCell className="tabular-nums">{brData(c.data)}</TableCell>
                        <TableCell className="tabular-nums">{c.horario?.slice(0, 5) ?? "—"}</TableCell>
                        <TableCell className="font-medium">{c.colaborador || "—"}</TableCell>
                        <TableCell className="max-w-[180px] truncate" title={c.empresa ?? ""}>{c.empresa || "—"}</TableCell>
                        <TableCell className="text-xs max-w-[220px] truncate" title={`${c.origem ?? ""} → ${c.destino ?? ""}`}>{c.origem || "—"} → {c.destino || "—"}</TableCell>
                        <TableCell className="text-xs">{c.motivo || "—"}</TableCell>
                        <TableCell className="text-xs">{c.tipo || "—"}</TableCell>
                        <TableCell className="text-xs">{c.servico_uber || "—"}</TableCell>
                        <TableCell className="text-right tabular-nums font-semibold">{fmtMoney(Number(c.valor || 0))}</TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground">{r > 0 ? fmtMoney(r) : "—"}</TableCell>
                        <TableCell className="text-xs">{c.forma_pagamento || "—"}</TableCell>
                        <TableCell>{statusCorrida(c) === "pendente"
                          ? <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/40">Pendente</Badge>
                          : <Badge className="bg-primary/15 text-primary border-primary/30">Ativa</Badge>}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </Card>
        </>
      )}

      <CorridaDialog open={novaOpen} onOpenChange={setNovaOpen} corrida={null} />
      <CorridaDialog open={!!editCorrida} onOpenChange={(o) => !o && setEditCorrida(null)} corrida={editCorrida} />
    </div>
    </TooltipProvider>
  );
}

function Lbl({ children }: { children: React.ReactNode }) {
  return <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">{children}</div>;
}

function Filtro({ label, value, onChange, options, todas, className }: { label: string; value?: string; onChange: (v: string) => void; options: string[]; todas?: boolean; className?: string }) {
  return (
    <div className={className}><Lbl>{label}</Lbl>
      <Select value={value ?? "all"} onValueChange={onChange}>
        <SelectTrigger><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="all">{todas ? "Todas" : "Todos"}</SelectItem>{options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  );
}

function Vazio({ texto }: { texto: string }) {
  return <div className="flex flex-col items-center justify-center gap-2 py-6 text-sm text-muted-foreground"><Inbox className="h-6 w-6 opacity-60" />{texto}</div>;
}

function Bloco({ titulo, sub, nota, icon: Icon, className, children, acao }: { titulo: string; sub?: string; nota?: string; icon?: any; className?: string; children: React.ReactNode; acao?: React.ReactNode }) {
  return (
    <Card className={`p-5 rounded-2xl border-border/60 shadow-sm min-w-0 ${className ?? ""}`}>
      <div className="flex items-start justify-between mb-4">
        <div><div className="text-sm font-semibold">{titulo}</div>{sub && <div className="text-xs text-muted-foreground">{sub}</div>}</div>
        <div className="flex items-center gap-2">{acao}{Icon && <Icon className="h-4 w-4 text-muted-foreground" />}</div>
      </div>
      {children}
      {nota && <div className="mt-2 text-[11px] text-muted-foreground">{nota}</div>}
    </Card>
  );
}

function Ranking({ linhas, sel, onPick }: { linhas: { nome: string; qtd: number; valor: number; naoInformado: boolean }[]; sel?: string; onPick: (n: string) => void }) {
  if (!linhas.length) return <Vazio texto="Sem dados no período" />;
  const max = Math.max(1, ...linhas.filter((l) => !l.naoInformado).map((l) => l.valor), ...linhas.map((l) => l.valor));
  return (
    <div className="space-y-2">
      {linhas.map((l, i) => (
        <button key={l.nome} onClick={() => onPick(l.nome)} className={`w-full text-left rounded-md px-1.5 py-1 hover:bg-muted/40 ${sel === l.nome ? "bg-primary/10" : ""}`}>
          <div className="flex items-center justify-between text-xs mb-1 gap-2">
            <span className={`truncate ${l.naoInformado ? "text-muted-foreground italic" : "font-medium"}`} title={l.nome}>{l.naoInformado ? "" : `${i + 1}. `}{l.nome}</span>
            <span className="tabular-nums whitespace-nowrap"><b>{fmtMoney(l.valor)}</b> <span className="text-muted-foreground">· {fmtNum(l.qtd)}</span></span>
          </div>
          <div className="h-1.5 rounded-full bg-muted overflow-hidden">
            <div className="h-full transition-all duration-500" style={{ width: `${(l.valor / max) * 100}%`, background: l.naoInformado ? CINZA : verde(Math.max(0.4, 1 - i * 0.06)) }} />
          </div>
        </button>
      ))}
    </div>
  );
}

function MesTip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const m = payload[0].payload;
  const d = (v: number | null) => (v === null ? "—" : `${v >= 0 ? "+" : ""}${fmtPct(v)}`);
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md tabular-nums">
      <div className="font-semibold mb-1">{m.label}{m.atual ? " (em andamento)" : ""}</div>
      <div>Gasto líquido: <b>{fmtMoney(m.valor)}</b> <span className="text-muted-foreground">({d(m.dValor)})</span></div>
      <div>Corridas: <b>{fmtNum(m.qtd)}</b> <span className="text-muted-foreground">({d(m.dQtd)})</span></div>
    </div>
  );
}

function Kpi({ icon: Icon, label, value, sub, delta, ant, custo }: { icon: any; label: string; value: string; sub: string; delta: number | null; ant: string; custo?: boolean }) {
  const cor = delta === null || delta === 0 || !custo ? "text-muted-foreground" : delta > 0 ? "text-amber-600 dark:text-amber-400" : "text-primary";
  const Arrow = (delta ?? 0) >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <Card className="p-4 rounded-2xl border-border/60 shadow-sm">
      <div className="flex items-start justify-between">
        <div className="h-9 w-9 rounded-xl flex items-center justify-center bg-primary/10 text-primary"><Icon className="h-4 w-4" /></div>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className={`inline-flex items-center gap-0.5 text-[11px] font-semibold tabular-nums ${cor}`}>
              {delta === null ? "—" : <><Arrow className="h-3 w-3" />{fmtPct(Math.abs(delta))}</>}
            </span>
          </TooltipTrigger>
          <TooltipContent>Comparado a {ant}</TooltipContent>
        </Tooltip>
      </div>
      <div className="mt-3 text-2xl font-bold tabular-nums leading-none">{value}</div>
      <div className="mt-1 text-xs font-semibold">{label}</div>
      <div className="text-[10px] text-muted-foreground">{sub}</div>
    </Card>
  );
}

const MESES_LONGOS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

/** Date field: click opens the calendar; typing still works. */
function DataInput({ value, onChange, ...rest }: { value: string; onChange: (v: string) => void; "aria-label"?: string }) {
  return (
    <Input type="date" value={value} {...rest} onChange={(e) => onChange(e.target.value)}
      onClick={(e) => { try { (e.currentTarget as HTMLInputElement).showPicker?.(); } catch { /* not supported */ } }} />
  );
}

/** Month + year picker: selects the whole month (1st to last day). */
function MesAno({ de, ate, anos, onPick }: { de: string; ate: string; anos: number[]; onPick: (de: string, ate: string) => void }) {
  const [y, m] = (de || ymd(new Date())).split("-").map(Number);
  const mesInteiro = !!de && !!ate && de.endsWith("-01") && ate === ymd(new Date(y, m, 0));
  const escolher = (ano: number, mes: number) => onPick(ymd(new Date(ano, mes, 1)), ymd(new Date(ano, mes + 1, 0)));
  return (
    <div className="flex items-center gap-1.5">
      <CalendarDays className="h-4 w-4 text-primary" />
      <Select value={mesInteiro ? String(m - 1) : ""} onValueChange={(v) => escolher(y, Number(v))}>
        <SelectTrigger className="h-7 w-[120px] text-xs rounded-full" aria-label="Mês"><SelectValue placeholder="Mês" /></SelectTrigger>
        <SelectContent>{MESES_LONGOS.map((n, i) => <SelectItem key={n} value={String(i)}>{n}</SelectItem>)}</SelectContent>
      </Select>
      <Select value={String(y)} onValueChange={(v) => escolher(Number(v), mesInteiro ? m - 1 : 0)}>
        <SelectTrigger className="h-7 w-[86px] text-xs rounded-full" aria-label="Ano"><SelectValue /></SelectTrigger>
        <SelectContent>{anos.map((a) => <SelectItem key={a} value={String(a)}>{a}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  );
}

function Comparativo({ label, atual, anterior, fmt, custo }: { label: string; atual: number; anterior: number; fmt: (v: number) => string; custo?: boolean }) {
  const d = pctDelta(atual, anterior);
  const sobe = (d ?? 0) > 0;
  const cor = d === null || d === 0 ? "text-muted-foreground bg-muted" : sobe === !!custo ? "text-amber-700 dark:text-amber-400 bg-amber-500/10" : "text-primary bg-primary/10";
  const Arrow = sobe ? ArrowUpRight : ArrowDownRight;
  const max = Math.max(atual, anterior, 1);
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-semibold">{label}</span>
        <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${cor}`}>
          {d === null ? "sem base" : <><Arrow className="h-3.5 w-3.5" />{fmtPct(Math.abs(d))}</>}
        </span>
      </div>
      <div className="space-y-1.5 text-xs tabular-nums">
        <div className="flex items-center gap-2"><span className="w-16 text-muted-foreground">Atual</span>
          <div className="flex-1 h-2.5 rounded-full bg-muted overflow-hidden"><div className="h-full bg-primary transition-all duration-500" style={{ width: `${(atual / max) * 100}%` }} /></div>
          <b className="w-28 text-right">{fmt(atual)}</b></div>
        <div className="flex items-center gap-2"><span className="w-16 text-muted-foreground">Anterior</span>
          <div className="flex-1 h-2.5 rounded-full bg-muted overflow-hidden"><div className="h-full bg-primary/35 transition-all duration-500" style={{ width: `${(anterior / max) * 100}%` }} /></div>
          <span className="w-28 text-right text-muted-foreground">{fmt(anterior)}</span></div>
      </div>
    </div>
  );
}

function RankingResp({ linhas, sel, onPick }: { linhas: { nome: string; qtd: number; valor: number; pct: number; pos: number; naoInformado: boolean }[]; sel?: string; onPick: (n: string) => void }) {
  if (!linhas.length) return <Vazio texto="Sem corridas no período" />;
  return (
    <Table>
      <TableHeader><TableRow>
        <TableHead className="w-10">#</TableHead><TableHead>Responsável</TableHead><TableHead className="text-right">Corridas</TableHead>
        <TableHead className="text-right">Valor gasto</TableHead><TableHead className="w-[30%]">Participação</TableHead>
      </TableRow></TableHeader>
      <TableBody>
        {linhas.map((l) => (
          <TableRow key={l.nome} onClick={() => onPick(l.nome)} className={`cursor-pointer ${sel === l.nome ? "bg-primary/10" : ""}`}>
            <TableCell>{l.pos ? <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${l.pos === 1 ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{l.pos}</span> : <span className="text-muted-foreground">—</span>}</TableCell>
            <TableCell className={l.naoInformado ? "text-muted-foreground italic" : "font-semibold"}>{l.nome}</TableCell>
            <TableCell className="text-right tabular-nums">{fmtNum(l.qtd)}</TableCell>
            <TableCell className="text-right tabular-nums font-semibold">{fmtMoney(l.valor)}</TableCell>
            <TableCell>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden"><div className="h-full transition-all duration-500" style={{ width: `${l.pct}%`, background: l.naoInformado ? CINZA : "hsl(var(--primary))" }} /></div>
                <span className="w-12 text-right text-xs tabular-nums">{fmtPct(l.pct)}</span>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function RespTip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const r = payload[0].payload;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md tabular-nums">
      <div className="font-semibold mb-1">{r.nome}</div>
      <div>Valor gasto: <b>{fmtMoney(r.valor)}</b></div>
      <div>Participação: <b>{fmtPct(r.pct)}</b></div>
      <div>Corridas: <b>{fmtNum(r.qtd)}</b></div>
    </div>
  );
}

function Destaque({ icon: Icon, titulo, valor, nome, detalhe, pct, onNome, onDetalhe, atencao }: { icon: any; titulo: string; valor: string; nome?: string; detalhe: string; pct?: number; onNome?: () => void; onDetalhe?: () => void; atencao?: boolean }) {
  return (
    <Card className="p-5 rounded-2xl border-border/60 shadow-sm min-w-0">
      <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
        <span className={`h-7 w-7 rounded-lg flex items-center justify-center ${atencao ? "bg-amber-500/10 text-amber-600 dark:text-amber-400" : "bg-primary/10 text-primary"}`}><Icon className="h-4 w-4" /></span>
        <span className="truncate">{titulo}</span>
      </div>
      <div className="mt-3 text-3xl font-bold tabular-nums leading-none">{valor}</div>
      {nome && (onNome
        ? <button className="mt-2 block max-w-full truncate text-sm font-semibold hover:underline text-left" title={nome} onClick={onNome}>{nome}</button>
        : <div className="mt-2 truncate text-sm font-semibold" title={nome}>{nome}</div>)}
      <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
        <span>{detalhe}</span>
        {pct !== undefined && <span className="rounded-full bg-primary/10 px-2 py-0.5 font-semibold text-primary">{fmtPct(pct)} do gasto</span>}
        {onDetalhe && <button className="ml-auto font-semibold text-primary hover:underline" onClick={onDetalhe}>Ver alertas →</button>}
      </div>
    </Card>
  );
}
