import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { Eye, Pencil, FileSpreadsheet, FileText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { montarEmailCenario } from "../../../supabase/functions/_shared/cenario-envio";
import { dataCorteMovimentacao } from "../../../supabase/functions/_shared/data-corte";
import { separarFechamentoRelatorio } from "../../../supabase/functions/_shared/relatorio-email-layout";
import { corpoParaHtml } from "../../../supabase/functions/_shared/email-modelo-render";
import { resolverEmailLote, type EdicaoEmailLote } from "../../../supabase/functions/_shared/relatorio-lote-edicao";

export function RelatorioLoteEmailPreview({ item, edicao = {}, onAplicar, onClose }: {
  item: { id: string; nome: string; contrato: string | null; destinatarios: string; cc: string };
  edicao?: EdicaoEmailLote;
  onAplicar: (enderecos: { destinatarios: string; cc: string }, edicao: EdicaoEmailLote) => void;
  onClose: () => void;
}) {
  const [editar, setEditar] = useState(false);
  const [rascunho, setRascunho] = useState({ destinatarios: item.destinatarios, cc: item.cc, assunto: "", corpo: "", fechamento: "" });
  const client = useQueryClient();
  const fonte = useQuery({
    queryKey: ["email-previa-lote", item.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("movimentacoes")
        .select("mes_referencia, periodo, empresas(nome, codigo_contrato)")
        .eq("id", item.id).maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("Movimentação não encontrada ou sem acesso.");
      return data;
    },
  });
  // O lote usa este texto fixo como base, sem alterar modelos salvos.
  const empresa = fonte.data?.empresas;
  const base = fonte.data ? montarEmailCenario("dentro_periodo", {
    codigo: empresa?.codigo_contrato ?? "", nome: empresa?.nome ?? "",
    corte: dataCorteMovimentacao(fonte.data.periodo, fonte.data.mes_referencia),
  }) : null;
  const email = base ? resolverEmailLote(base, edicao) : null;
  const partes = email ? separarFechamentoRelatorio(email.texto) : null;
  const aplicar = useMutation({
    mutationFn: async () => {
      if (!base) throw new Error("Aguarde a prévia do e-mail.");
      const novaEdicao = { assuntoEditado: rascunho.assunto.trim(), corpoEditado: rascunho.corpo.trim(), fechamentoEditado: rascunho.fechamento.trim() };
      const validado = resolverEmailLote(base, novaEdicao);
      if (validado.erro) throw new Error(validado.erro);
      const separar = (texto: string) => [...new Set(texto.split(/[,;\s]+/).filter(Boolean).map(e => e.toLowerCase()))];
      const para = separar(rascunho.destinatarios), copia = separar(rascunho.cc);
      if (!z.array(z.string().email()).min(1).max(20).safeParse(para).success || !z.array(z.string().email()).max(20).safeParse(copia).success) throw new Error("Informe e-mails válidos: pelo menos um destinatário e até 20 endereços em cada campo.");
      const enderecos = { destinatarios: para.join(", "), cc: copia.join(", ") };
      if (enderecos.destinatarios !== item.destinatarios || enderecos.cc !== item.cc) {
        const { data: atual, error } = await supabase.from("movimentacao_relatorios").select("status, confirmacao, destinatarios, cc").eq("movimentacao_id", item.id).maybeSingle();
        if (error) throw error;
        if (!atual || atual.status !== "Pronto para envio" || atual.confirmacao !== "Aguardando" || atual.destinatarios !== item.destinatarios || (atual.cc ?? "") !== item.cc) throw new Error("Registro alterado. Feche esta janela e prepare os relatórios novamente.");
        let consulta = supabase.from("movimentacao_relatorios").update(enderecos).eq("movimentacao_id", item.id).eq("status", "Pronto para envio").eq("confirmacao", "Aguardando").eq("destinatarios", atual.destinatarios);
        consulta = atual.cc == null ? consulta.is("cc", null) : consulta.eq("cc", atual.cc);
        const { data: salvo, error: erroSalvar } = await consulta.select("movimentacao_id").maybeSingle();
        if (erroSalvar) throw erroSalvar;
        if (!salvo) throw new Error("O registro mudou ou você não tem permissão para salvar os endereços. Prepare novamente.");
        await client.invalidateQueries({ queryKey: ["movimentacao-relatorios"] });
      }
      return { enderecos, novaEdicao };
    },
    onSuccess: ({ enderecos, novaEdicao }) => { onAplicar(enderecos, novaEdicao); setEditar(false); },
  });
  const iniciarEdicao = () => {
    if (!email || !partes) return;
    aplicar.reset();
    setRascunho({ destinatarios: item.destinatarios, cc: item.cc, assunto: email.assunto, corpo: partes.mensagem, fechamento: email.fechamento });
    setEditar(true);
  };

  return <Dialog open onOpenChange={open => { if (!open && !aplicar.isPending) onClose(); }}>
    <DialogContent className="flex max-h-[min(90dvh,860px)] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-[720px]">
      <DialogHeader className="shrink-0 space-y-0 border-l-0 border-b px-5 py-5 text-left sm:px-6">
        <div className="flex items-center gap-3 pr-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Eye className="h-5 w-5" aria-hidden="true" /></span>
          <div className="space-y-1.5"><DialogTitle>Prévia do E-mail</DialogTitle><DialogDescription>{item.nome} · Contrato #{item.contrato ?? "Não informado"}</DialogDescription></div>
        </div>
      </DialogHeader>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
        {fonte.isPending && <p role="status" className="text-sm text-muted-foreground">Carregando prévia do e-mail...</p>}
        {fonte.isError && <div role="alert" className="space-y-3 text-sm"><p className="text-destructive">Não foi possível carregar a prévia do e-mail.</p><Button variant="outline" size="sm" onClick={() => fonte.refetch()}>Tentar novamente</Button></div>}
        {email && partes && editar && <div className="space-y-4">
          <p className="rounded-lg bg-primary/5 p-3 text-sm text-muted-foreground">O texto vale só para este envio. Ao salvar, os destinatários e a cópia ficam no registro deste relatório, sem mudar os contatos da empresa.</p>
          <div className="space-y-2"><Label htmlFor="lote-para">Destinatários</Label><Textarea id="lote-para" value={rascunho.destinatarios} disabled={aplicar.isPending} onChange={e => setRascunho(r => ({ ...r, destinatarios: e.target.value }))} /><p className="text-xs text-muted-foreground">Separe os endereços por vírgula ou ponto e vírgula.</p></div>
          <div className="space-y-2"><Label htmlFor="lote-cc">Com cópia (Cc)</Label><Textarea id="lote-cc" value={rascunho.cc} disabled={aplicar.isPending} onChange={e => setRascunho(r => ({ ...r, cc: e.target.value }))} /></div>
          <div className="space-y-2"><Label htmlFor="lote-assunto">Assunto</Label><Input id="lote-assunto" maxLength={300} value={rascunho.assunto} disabled={aplicar.isPending} onChange={e => setRascunho(r => ({ ...r, assunto: e.target.value }))} /></div>
          <div className="space-y-2"><Label htmlFor="lote-mensagem">Mensagem</Label><Textarea id="lote-mensagem" rows={10} maxLength={20000} value={rascunho.corpo} disabled={aplicar.isPending} onChange={e => setRascunho(r => ({ ...r, corpo: e.target.value }))} /></div>
          <div className="space-y-2"><Label htmlFor="lote-fechamento">Texto acima da assinatura</Label><Textarea id="lote-fechamento" maxLength={2000} value={rascunho.fechamento} disabled={aplicar.isPending} onChange={e => setRascunho(r => ({ ...r, fechamento: e.target.value }))} /><p className="text-xs text-muted-foreground">Deixe vazio para enviar sem despedida. Os anexos e a assinatura são preservados.</p></div>
          {aplicar.isError && <p role="alert" className="text-sm text-destructive">{aplicar.error instanceof Error ? aplicar.error.message : "Não foi possível salvar as alterações."}</p>}
        </div>}
        {email && partes && !editar && <>
          {email.editado && <p className="text-xs font-medium text-primary">Texto ajustado só para este envio</p>}
          <dl className="space-y-3 rounded-xl border bg-muted/30 p-3 text-sm">
            <div><dt className="text-xs text-muted-foreground">Para</dt><dd className="break-words">{item.destinatarios}</dd></div>
            {item.cc.trim() && <div><dt className="text-xs text-muted-foreground">Com cópia (Cc)</dt><dd className="break-words">{item.cc}</dd></div>}
            <div><dt className="text-xs text-muted-foreground">Assunto</dt><dd className="break-words font-semibold">{email.assunto}</dd></div>
          </dl>
          <div className="space-y-4 rounded-xl border bg-background p-4 text-sm leading-relaxed" style={{ fontFamily: "Arial, sans-serif" }}>
            <div dangerouslySetInnerHTML={{ __html: corpoParaHtml(partes.mensagem) }} />
            <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">O resumo da última página do PDF será incluído aqui no envio.</p>
            <div dangerouslySetInnerHTML={{ __html: corpoParaHtml(email.fechamento) }} />
            <p className="text-xs text-muted-foreground">Assinatura do remetente ou assinatura padrão da Samel, conforme o cadastro.</p>
          </div>
          <div className="space-y-2 text-sm"><p className="font-medium">Anexos do envio</p><div className="flex flex-wrap gap-2"><span className="inline-flex items-center gap-2 rounded-lg border px-3 py-2"><FileText className="h-4 w-4 text-primary" aria-hidden="true" />Relatório de Vidas (PDF)</span><span className="inline-flex items-center gap-2 rounded-lg border px-3 py-2"><FileSpreadsheet className="h-4 w-4 text-primary" aria-hidden="true" />Excel</span></div><p className="text-xs text-muted-foreground">Os arquivos são gerados e conferidos ao confirmar o envio. Se houver grupo financeiro, os relatórios dos demais contratos ativos também serão anexados.</p></div>
        </>}
      </div>
      <DialogFooter className="gap-2 shrink-0 border-t bg-muted/20 px-5 py-4 sm:px-6">{editar ? <><Button type="button" variant="outline" disabled={aplicar.isPending} onClick={() => setEditar(false)}>Cancelar edição</Button><Button type="button" disabled={aplicar.isPending} onClick={() => aplicar.mutate()}>{aplicar.isPending ? "Salvando..." : "Salvar alterações"}</Button></> : <><Button type="button" variant="outline" onClick={onClose}>Voltar ao envio</Button><Button type="button" disabled={!email} onClick={iniciarEdicao}><Pencil className="mr-2 h-4 w-4" aria-hidden="true" />Editar e-mail</Button></>}</DialogFooter>
    </DialogContent>
  </Dialog>;
}