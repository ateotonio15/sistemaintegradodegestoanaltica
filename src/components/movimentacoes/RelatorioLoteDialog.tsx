import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { CalendarDays, CheckCircle2, Eye, Info, Mail, Send } from "lucide-react";
import { RelatorioLoteEmailPreview } from "./RelatorioLoteEmailPreview";
import type { EdicaoEmailLote } from "../../../supabase/functions/_shared/relatorio-lote-edicao";
import { gerarRelatoriosPortal } from "@/services/portalEmpresaRelatorios";
import { enviarRelatoriosPortal } from "@/services/enviarRelatoriosPortal";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

export function RelatorioLoteDialog({ items, resumo, contexto, onClose, avisoSuspensos }: {
  items: { id: string; empresaId: string | null; nome: string; contrato: string | null; periodo: string; destinatarios: string; cc: string }[];
  resumo: { selecionadas: number; prontas: number; semDestinatario: number; comErro: number };
  contexto: string;
  onClose: () => void;
  avisoSuspensos?: string | null;
}) {
  const [lote, setLote] = useState(() => items.map(i => Object.freeze({ ...i })));
  const [edicoes, setEdicoes] = useState<Record<string, EdicaoEmailLote>>({});
  const [selecionados, setSelecionados] = useState(() => new Set(items.map(i => i.id)));
  const [previa, setPrevia] = useState<(typeof items)[number] | null>(null);
  const loteSelecionado = lote.filter(i => selecionados.has(i.id));
  const [progresso, setProgresso] = useState("");
  const [resultados, setResultados] = useState<{ id: string; mensagem: string; erro: boolean }[]>([]);
  const { toast } = useToast();
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: async (envio: typeof lote) => {
      if (!envio.length) throw new Error("Selecione pelo menos uma empresa para enviar.");
      let enviados = 0;
      for (const item of envio) {
        setProgresso(`Gerando e enviando: Empresa: ${item.nome} | Contrato: #${item.contrato}`);
        try {
          const { data: registro, error } = await supabase.from("movimentacao_relatorios").select("status, confirmacao, destinatarios, cc").eq("movimentacao_id", item.id).maybeSingle();
          if (error || registro?.status !== "Pronto para envio" || registro.confirmacao !== "Aguardando" || registro.destinatarios !== item.destinatarios || (registro.cc ?? "") !== item.cc) throw new Error("Registro alterado. Prepare os relatórios novamente.");
          const controller = new AbortController();
          const arquivos = await gerarRelatoriosPortal(item.contrato, controller.signal);
          await enviarRelatoriosPortal({ ...edicoes[item.id], movimentacaoId: item.id, empresaId: item.empresaId, onProgresso: msg => setProgresso(`Empresa: ${item.nome} | Contrato: #${item.contrato} — ${msg}`), contrato: item.contrato, destinatarios: item.destinatarios.split(/[,;\s]+/).filter(Boolean), cc: item.cc.split(/[,;\s]+/).filter(Boolean), arquivos, lote: true });
          enviados++;
          setResultados(r => [...r, { id: item.id, mensagem: "E-mail enviado", erro: false }]);
        } catch (e) {
          setResultados(r => [...r, { id: item.id, mensagem: e instanceof Error ? e.message : "Falha no envio", erro: true }]);
        }
      }
      setProgresso("");
      return enviados;
    },
    onSuccess: async (total, envio) => {
      await client.invalidateQueries({ queryKey: ["movimentacao-relatorios"] });
      await client.invalidateQueries({ queryKey: ["movimentacoes"] });
      toast({ title: `${total} e-mail(s) enviado(s)`, description: total !== envio.length ? "Confira os erros apresentados no lote." : undefined });
    },
    onError: (e: Error) => toast({ title: "Não foi possível registrar o envio", description: e.message, variant: "destructive" }),
  });
  return <Dialog open onOpenChange={o => { if (!o && !save.isPending) onClose(); }}>
    <DialogContent className="flex max-h-[min(90dvh,860px)] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-[720px]">
      <DialogHeader className="shrink-0 space-y-0 border-l-0 border-b border-border px-5 py-5 text-left sm:px-6">
        <div className="flex items-center gap-3 pr-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Send className="h-5 w-5" aria-hidden="true" /></span>
          <div className="space-y-1.5"><DialogTitle>Enviar Relatórios</DialogTitle><DialogDescription>Confirme o envio dos relatórios de vidas aptos</DialogDescription></div>
        </div>
      </DialogHeader>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-sm"><span className="flex items-center gap-2 text-muted-foreground"><CalendarDays className="h-4 w-4" aria-hidden="true" />Período</span><span className="font-medium">{contexto}</span></div>
      <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-muted/30 p-3"><dt className="text-xs text-muted-foreground">Empresas selecionadas</dt><dd className="mt-1 text-2xl font-semibold tabular-nums">{resumo.selecionadas}</dd></div>
        <div className="rounded-xl border border-success/20 bg-success/5 p-3"><dt className="text-xs text-muted-foreground">Prontas</dt><dd className="mt-1 text-2xl font-semibold tabular-nums text-success">{resumo.prontas}</dd></div>
        <div className="rounded-xl border border-border bg-muted/30 p-3"><dt className="text-xs text-muted-foreground">Sem destinatário</dt><dd className="mt-1 text-2xl font-semibold tabular-nums text-warning">{resumo.semDestinatario}</dd></div>
        <div className="rounded-xl border border-border bg-muted/30 p-3"><dt className="text-xs text-muted-foreground">Com erro</dt><dd className="mt-1 text-2xl font-semibold tabular-nums text-destructive">{resumo.comErro}</dd></div>
      </dl>
      {avisoSuspensos && <p className="text-sm text-muted-foreground">{avisoSuspensos}</p>}
      <div className="flex items-start gap-2 rounded-lg bg-primary/5 px-3 py-3 text-sm"><Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" /><p className="text-muted-foreground">Empresas sem destinatário ou com erro não bloqueiam as demais. Marque apenas as empresas que deseja enviar.</p></div>
      <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-medium">{loteSelecionado.length} de {lote.length} empresas prontas selecionadas</span>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" disabled={save.isPending || resultados.length > 0 || selecionados.size === lote.length} onClick={() => setSelecionados(new Set(lote.map(i => i.id)))}>Selecionar todas</Button>
          <Button type="button" variant="outline" size="sm" disabled={save.isPending || resultados.length > 0 || !selecionados.size} onClick={() => setSelecionados(new Set())}>Desmarcar todas</Button>
        </div>
      </div>
      <ul className="space-y-2">{lote.map(i => <li key={i.id} className={`flex items-start gap-3 rounded-xl border p-3 text-sm transition-colors ${selecionados.has(i.id) ? "border-primary/25 bg-primary/5" : "border-border bg-card"}`}>
        <Checkbox id={`envio-${i.id}`} className="mt-1 shrink-0" checked={selecionados.has(i.id)} disabled={save.isPending || resultados.length > 0} aria-label={`Selecionar ${i.nome}, contrato ${i.contrato ?? "Não informado"}`} onCheckedChange={checked => setSelecionados(atual => { const proximo = new Set(atual); if (checked === true) proximo.add(i.id); else proximo.delete(i.id); return proximo; })} />
        <div className="min-w-0 flex-1 space-y-1.5"><label htmlFor={`envio-${i.id}`} className="block font-semibold break-words cursor-pointer">{i.nome}</label><div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground"><span>Contrato: <span className="font-medium text-foreground">#{i.contrato ?? "Não informado"}</span></span><span>Período: {i.periodo}</span></div><div className="flex items-start gap-1.5 text-xs text-muted-foreground"><Mail className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /><span className="min-w-0 break-words">{i.destinatarios}</span></div><Button type="button" variant="outline" size="sm" className="gap-2" aria-label={`Visualizar e-mail de ${i.nome}, contrato ${i.contrato ?? "Não informado"}`} disabled={save.isPending || resultados.length > 0} onClick={() => setPrevia(i)}><Eye className="h-4 w-4" aria-hidden="true" />Visualizar e-mail</Button>{resultados.filter(r => r.id === i.id).map(r => <p key={r.id} className={r.erro ? "text-destructive" : "text-success"}>{r.mensagem}</p>)}</div>
      </li>)}</ul>
      </div>
      {progresso && <p role="status" className="text-sm break-words">{progresso}</p>}
      </div>
      <form className="shrink-0 border-t border-border bg-muted/20 px-5 py-4 sm:px-6" onSubmit={e => { e.preventDefault(); if (!save.isPending && !resultados.length && loteSelecionado.length) save.mutate([...loteSelecionado]); }}>
        <DialogFooter className="gap-3 sm:items-center sm:justify-between sm:space-x-0"><p className="flex items-center gap-2 text-sm font-medium" aria-live="polite"><CheckCircle2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />{loteSelecionado.length} relatórios selecionados para envio.</p><div className="flex gap-2"><Button className="flex-1 sm:flex-none" type="button" variant="outline" disabled={save.isPending} onClick={onClose}>{resultados.length ? "Fechar" : "Cancelar"}</Button><Button className="flex-1 gap-2 sm:flex-none" type="submit" disabled={save.isPending || !loteSelecionado.length || resultados.length > 0}><Send className="h-4 w-4" aria-hidden="true" />{save.isPending ? "Enviando..." : "Confirmar envio"}</Button></div></DialogFooter>
      </form>
    </DialogContent>
    {previa && <RelatorioLoteEmailPreview item={previa} edicao={edicoes[previa.id]} onAplicar={(enderecos, edicao) => {
      const atualizado = Object.freeze({ ...previa, ...enderecos });
      setLote(atual => atual.map(i => i.id === previa.id ? atualizado : i));
      setEdicoes(atual => ({ ...atual, [previa.id]: edicao }));
      setPrevia(atualizado);
    }} onClose={() => setPrevia(null)} />}
  </Dialog>;
}
