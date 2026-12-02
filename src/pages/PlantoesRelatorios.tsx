import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Download, FileText, BarChart3, Loader2, ListChecks } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { parseAssunto } from "@/components/plantoes/AtendimentoDialog";
import { RelatorioVisualAtendimentos } from "@/components/plantoes/RelatorioVisualAtendimentos";
import { ListasClassificacaoDialog, useListasClassificacao } from "@/components/plantoes/ListasClassificacaoDialog";
import { periodoAnterior, validarPeriodo, type AtendRel } from "@/lib/relatorio-atendimentos";
import * as XLSX from "xlsx";
import { parseObservacaoPlantao } from "@/lib/plantoes-observacao";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { usePlantaoEmpresas, usePlantoesRealtime } from "@/hooks/usePlantoes";
import { ExportarBIDialog } from "@/components/plantoes/ExportarBIDialog";
import { RevisarAssuntosBIDialog } from "@/components/plantoes/RevisarAssuntosBIDialog";
import { isoLocalBI, type EscopoBI } from "@/lib/plantao-bi";

export default function PlantoesRelatorios() {
  usePlantoesRealtime();
  const { user, loading: authLoading, isAdmin, isExecutivo } = useAuth();
  const qc = useQueryClient();
  const { data: listas } = useListasClassificacao();
  const [relOpen, setRelOpen] = useState(false);
  const [listasOpen, setListasOpen] = useState(false);
  const [gerando, setGerando] = useState(false);
  const [bi, setBi] = useState<{ escopo: EscopoBI; versao: "completo" | "gerencial" } | null>(null);
  const [revisaoOpen, setRevisaoOpen] = useState(false);
  const [relDados, setRelDados] = useState<{ rows: AtendRel[]; anteriores: AtendRel[]; aviso: string | null } | null>(null);
  const { data: empresas = [] } = usePlantaoEmpresas();
  const today = new Date();
  const monthStart = isoLocalBI(new Date(today.getFullYear(), today.getMonth(), 1));
  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(isoLocalBI(today));
  const [empresaId, setEmpresaId] = useState<string>("all");

  const { data: rows = [] } = useQuery({
    queryKey: ["plantoes-rel", from, to, empresaId],
    enabled: !authLoading && !!user,
    queryFn: async () => {
      let q = supabase
        .from("plantoes_atendimentos")
        .select("*, plantao:plantoes!inner(id, data, turno, plantonista, empresa_id, empresa:plantoes_empresas(nome))")
        .gte("plantao.data", from)
        .lte("plantao.data", to)
        .order("created_at", { ascending: false });
      if (empresaId !== "all") q = q.eq("plantao.empresa_id", empresaId);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });

  const kpis = useMemo(() => ({
    total: rows.length,
    resolvidos: rows.filter((r: any) => r.resolvido).length,
    abertos: rows.filter((r: any) => !r.resolvido).length,
  }), [rows]);

  const linhas = useMemo(
    () =>
      rows.map((r: any) => {
        const { matricula, observacao } = parseObservacaoPlantao(r.observacao);
        return { ...r, matricula, observacaoLimpa: observacao };
      }),
    [rows],
  );

  const buscar = async (de: string, ate: string) => {
    const todos: any[] = [];
    for (let ini = 0; ; ini += 1000) {
      let q = supabase
        .from("plantoes_atendimentos")
        .select("id, hora, cpf, assunto, resolvido, motivo, especialidade, plantao:plantoes!inner(data, empresa_id)")
        .gte("plantao.data", de).lte("plantao.data", ate);
      if (empresaId !== "all") q = q.eq("plantao.empresa_id", empresaId);
      const { data, error } = await q.order("id").range(ini, ini + 999);
      if (error) throw error;
      todos.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }
    return todos;
  };
  const paraRel = (r: any): AtendRel => {
    const p = parseAssunto(r.assunto, r.resolvido);
    return { data: r.plantao?.data, hora: r.hora, cpf: r.cpf, tipo: p.tipo, canal: p.canal, resolvido: !!r.resolvido, motivo: r.motivo, especialidade: r.especialidade };
  };

  const gerarRelatorio = async () => {
    const erro = validarPeriodo(from, to);
    if (erro) { toast.error(erro); return; }
    setGerando(true);
    try {
      let atuais = await buscar(from, to);
      let aviso: string | null = null;
      const pend = atuais.filter((r) => !r.motivo).map((r) => r.id);
      if (pend.length) {
        let falhou = false, parar = false, feitos = 0;
        const lotes: string[][] = [];
        for (let i = 0; i < pend.length; i += 40) lotes.push(pend.slice(i, i + 40));
        const tid = toast.loading(`Classificando ${pend.length} atendimento(s)...`);
        const worker = async () => {
          while (lotes.length && !parar) {
            const ids = lotes.shift()!;
            const { data, error } = await supabase.functions.invoke("classificar-motivo-atendimento", { body: { ids } });
            if (error || (data as any)?.error) { falhou = true; parar = true; }
            else if ((data as any)?.falhas) falhou = true;
            feitos += ids.length;
            toast.loading(`Classificando atendimentos... ${Math.min(feitos, pend.length)}/${pend.length}`, { id: tid });
          }
        };
        await Promise.all([worker(), worker(), worker(), worker()]);
        toast.dismiss(tid);
        if (falhou) aviso = "A classificação automática não conseguiu analisar alguns atendimentos; eles aparecem como \"Outros\".";
        atuais = await buscar(from, to);
        qc.invalidateQueries({ queryKey: ["plantoes-rel"] });
      }
      const ant = periodoAnterior(from, to);
      const anteriores = await buscar(ant.de, ant.ate);
      setRelDados({ rows: atuais.map(paraRel), anteriores: anteriores.map(paraRel), aviso });
      setRelOpen(true);
    } catch {
      toast.error("Não foi possível gerar o relatório.");
    } finally { setGerando(false); }
  };

  const corrigir = async (id: string, motivo: string, especialidade: string | null) => {
    const { error } = await supabase.from("plantoes_atendimentos").update({
      motivo, especialidade: motivo === "Consulta com especialista" ? (especialidade ?? "Outras especialidades") : null,
      classificacao_origem: "manual", classificado_em: new Date().toISOString(),
    }).eq("id", id);
    if (error) toast.error("Sem permissão para corrigir esta classificação.");
    else { toast.success("Classificação corrigida."); qc.invalidateQueries({ queryKey: ["plantoes-rel"] }); }
  };

  const exportar = () => {
    const data = linhas.map((r: any) => ({
      Data: r.plantao?.data,
      Empresa: r.plantao?.empresa?.nome,
      Turno: r.plantao?.turno,
      Plantonista: r.plantao?.plantonista,
      Hora: r.hora,
      Cliente: r.nome_cliente,
      CPF: r.cpf,
      Matrícula: r.matricula || "—",
      Assunto: r.assunto,
      Resolvido: r.resolvido ? "Sim" : "Não",
      Observação: r.observacaoLimpa,
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, "Atendimentos");
    XLSX.writeFile(wb, `plantoes-${from}-a-${to}.xlsx`);
  };

  const abrirBI = (versao: "completo" | "gerencial") => {
    const erro = validarPeriodo(from, to);
    if (erro) { toast.error(erro); return; }
    const empresa = empresas.find((e) => e.id === empresaId);
    if (!empresa) { toast.info("Selecione uma empresa antes de exportar o BI."); return; }
    setBi({ escopo: { empresaId, empresa: empresa.nome, de: from, ate: to }, versao });
  };

  const exportarPdf = async () => {
    const { default: jsPDF } = await import("jspdf");
    const { default: autoTable } = await import("jspdf-autotable");
    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
    const fmt = (d?: string) => (d ? new Date(d + "T00:00:00").toLocaleDateString("pt-BR") : "—");
    doc.setFontSize(14);
    doc.text("Relatório de Atendimentos - Plantões", 40, 40);
    doc.setFontSize(10);
    doc.text(`Período: ${fmt(from)} a ${fmt(to)}  ·  Total: ${kpis.total}  ·  Resolvidos: ${kpis.resolvidos}  ·  Em aberto: ${kpis.abertos}`, 40, 58);
    autoTable(doc, {
      startY: 74,
      styles: { fontSize: 8, cellPadding: 4, overflow: "linebreak" },
      headStyles: { fillColor: [22, 101, 52], textColor: 255 },
      columnStyles: {
        7: { fontStyle: "bold" },
      },
      head: [[
        "Data", "Empresa", "Turno", "Plantonista", "Hora", "Cliente", "CPF", "Matrícula", "Assunto", "Resolvido", "Observação",
      ]],
      body: linhas.map((r: any) => [
        fmt(r.plantao?.data),
        r.plantao?.empresa?.nome ?? "—",
        r.plantao?.turno ?? "—",
        r.plantao?.plantonista ?? "—",
        r.hora ?? "—",
        r.nome_cliente ?? "—",
        r.cpf ?? "—",
        r.matricula || "—",
        r.assunto ?? "—",
        r.resolvido ? "Sim" : "Não",
        r.observacaoLimpa || "—",
      ]),
    });
    doc.save(`plantoes-${from}-a-${to}.pdf`);
  };

  return (
    <div className="p-2 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Button asChild variant="ghost" size="sm"><Link to="/plantoes"><ArrowLeft className="h-4 w-4 mr-1" /> Voltar</Link></Button>
          <Button asChild variant="outline" size="sm"><Link to="/plantoes/dashboard">Evolução</Link></Button>
        </div>
        <h1 className="text-xl font-bold">Relatório de Atendimentos</h1>
        <div className="flex flex-wrap gap-2">
          {isAdmin && <Button variant="ghost" size="sm" onClick={() => setListasOpen(true)}><ListChecks className="h-4 w-4 mr-1" /> Listas</Button>}
          <Button variant="secondary" onClick={gerarRelatorio} disabled={gerando}>{gerando ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <BarChart3 className="h-4 w-4 mr-1" />} Gerar relatório</Button>
          <Button variant="outline" onClick={() => exportarPdf()}><FileText className="h-4 w-4 mr-1" /> PDF</Button>
          <Button onClick={exportar}><Download className="h-4 w-4 mr-1" /> Exportar</Button>
        </div>
      </div>

      <Card><CardContent className="p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div><Label>De</Label><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><Label>Até</Label><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        <div>
          <Label>Empresa</Label>
          <Select value={empresaId} onValueChange={setEmpresaId}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {empresas.map((e) => <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </CardContent></Card>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {(isAdmin || isExecutivo) && <Button variant="ghost" size="sm" onClick={() => setRevisaoOpen(true)}><ListChecks className="mr-1 h-4 w-4" /> Revisar assuntos</Button>}
        <Button variant="outline" onClick={() => abrirBI("gerencial")}><BarChart3 className="mr-2 h-4 w-4" /> Exportar BI Gerencial</Button>
        {(isAdmin || isExecutivo) && <Button onClick={() => abrirBI("completo")}><Download className="mr-2 h-4 w-4" /> Exportar BI Completo</Button>}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Total</div><div className="text-2xl font-bold">{kpis.total}</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Resolvidos</div><div className="text-2xl font-bold text-emerald-600">{kpis.resolvidos}</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Em aberto</div><div className="text-2xl font-bold text-destructive">{kpis.abertos}</div></CardContent></Card>
      </div>

      <Card><CardContent className="p-0">
        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs">
              <tr>
                <th className="text-left p-2">Data</th>
                <th className="text-left p-2">Empresa</th>
                <th className="text-left p-2">Hora</th>
                <th className="text-left p-2">Cliente</th>
                <th className="text-left p-2">Matrícula</th>
                <th className="text-left p-2">Assunto</th>
                <th className="text-left p-2">Observação</th>
                <th className="text-left p-2">Motivo</th>
                <th className="text-left p-2">Especialidade</th>
                <th className="text-left p-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((r: any) => (
                <tr key={r.id} className="border-t">
                  <td className="p-2">{r.plantao?.data && new Date(r.plantao.data + "T00:00:00").toLocaleDateString("pt-BR")}</td>
                  <td className="p-2">{r.plantao?.empresa?.nome}</td>
                  <td className="p-2 font-mono text-xs">{r.hora ?? "—"}</td>
                  <td className="p-2">{r.nome_cliente}</td>
                  <td className="p-2 font-mono text-xs font-semibold">{r.matricula || "—"}</td>
                  <td className="p-2">{r.assunto ?? "—"}</td>
                  <td className="p-2 max-w-[280px] truncate" title={r.observacaoLimpa}>{r.observacaoLimpa || "—"}</td>
                  <td className="p-2 min-w-[170px]">
                    <Select value={r.motivo ?? ""} onValueChange={(v) => corrigir(r.id, v, r.especialidade)}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Não classificado" /></SelectTrigger>
                      <SelectContent>{(listas?.motivos ?? []).map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                    </Select>
                  </td>
                  <td className="p-2 min-w-[160px]">
                    {r.motivo === "Consulta com especialista" ? (
                      <Select value={r.especialidade ?? ""} onValueChange={(v) => corrigir(r.id, r.motivo, v)}>
                        <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="—" /></SelectTrigger>
                        <SelectContent>{(listas?.especialidades ?? []).map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                      </Select>
                    ) : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="p-2">{r.resolvido ? "Resolvido" : "Em aberto"}</td>
                </tr>
              ))}
              {linhas.length === 0 && <tr><td colSpan={10} className="p-6 text-center text-muted-foreground">Sem dados.</td></tr>}
            </tbody>
          </table>
        </div>
      </CardContent></Card>
      {relDados && (
        <RelatorioVisualAtendimentos open={relOpen} onOpenChange={setRelOpen} rows={relDados.rows} anteriores={relDados.anteriores}
          empresa={empresaId === "all" ? "Todas as empresas" : empresas.find((e) => e.id === empresaId)?.nome ?? ""}
          de={from} ate={to} avisoIA={relDados.aviso} />
      )}
      <ListasClassificacaoDialog open={listasOpen} onOpenChange={setListasOpen} />
      {bi && <ExportarBIDialog key={`${bi.escopo.empresaId}-${bi.escopo.de}-${bi.escopo.ate}-${bi.versao}`} open onOpenChange={(o) => { if (!o) setBi(null); }} escopo={bi.escopo} versao={bi.versao} />}
      {(isAdmin || isExecutivo) && <RevisarAssuntosBIDialog open={revisaoOpen} onOpenChange={setRevisaoOpen} rows={rows} />}
    </div>
  );
}
