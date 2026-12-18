import { useQuery } from "@tanstack/react-query";
import { Eye, FileSpreadsheet, FileText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { montarEmailCenario } from "../../../supabase/functions/_shared/cenario-envio";
import { dataCorteMovimentacao } from "../../../supabase/functions/_shared/data-corte";
import { separarFechamentoRelatorio } from "../../../supabase/functions/_shared/relatorio-email-layout";
import { corpoParaHtml } from "../../../supabase/functions/_shared/email-modelo-render";

export function RelatorioLoteEmailPreview({ item, onClose }: {
  item: { id: string; nome: string; contrato: string | null; destinatarios: string; cc: string };
  onClose: () => void;
}) {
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
  // O lote não envia cenário/modelo editado: o servidor usa este mesmo texto fixo.
  const empresa = fonte.data?.empresas;
  const email = fonte.data ? montarEmailCenario("dentro_periodo", {
    codigo: empresa?.codigo_contrato ?? "", nome: empresa?.nome ?? "",
    corte: dataCorteMovimentacao(fonte.data.periodo, fonte.data.mes_referencia),
  }) : null;
  const partes = email ? separarFechamentoRelatorio(email.texto) : null;

  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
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
        {email && partes && <>
          <dl className="space-y-3 rounded-xl border bg-muted/30 p-3 text-sm">
            <div><dt className="text-xs text-muted-foreground">Para</dt><dd className="break-words">{item.destinatarios}</dd></div>
            {item.cc.trim() && <div><dt className="text-xs text-muted-foreground">Com cópia (Cc)</dt><dd className="break-words">{item.cc}</dd></div>}
            <div><dt className="text-xs text-muted-foreground">Assunto</dt><dd className="break-words font-semibold">{email.assunto}</dd></div>
          </dl>
          <div className="space-y-4 rounded-xl border bg-background p-4 text-sm leading-relaxed" style={{ fontFamily: "Arial, sans-serif" }}>
            <div dangerouslySetInnerHTML={{ __html: corpoParaHtml(partes.mensagem) }} />
            <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">O resumo da última página do PDF será incluído aqui no envio.</p>
            <div dangerouslySetInnerHTML={{ __html: corpoParaHtml(partes.fechamento) }} />
            <p className="text-xs text-muted-foreground">Assinatura do remetente ou assinatura padrão da Samel, conforme o cadastro.</p>
          </div>
          <div className="space-y-2 text-sm"><p className="font-medium">Anexos do envio</p><div className="flex flex-wrap gap-2"><span className="inline-flex items-center gap-2 rounded-lg border px-3 py-2"><FileText className="h-4 w-4 text-primary" aria-hidden="true" />Relatório de Vidas (PDF)</span><span className="inline-flex items-center gap-2 rounded-lg border px-3 py-2"><FileSpreadsheet className="h-4 w-4 text-primary" aria-hidden="true" />Excel</span></div><p className="text-xs text-muted-foreground">Os arquivos são gerados e conferidos ao confirmar o envio. Se houver grupo financeiro, os relatórios dos demais contratos ativos também serão anexados.</p></div>
        </>}
      </div>
      <DialogFooter className="shrink-0 border-t bg-muted/20 px-5 py-4 sm:px-6"><Button type="button" variant="outline" onClick={onClose}>Voltar ao envio</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}