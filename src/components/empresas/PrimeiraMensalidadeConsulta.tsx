import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Receipt, Loader2 } from "lucide-react";
import { formatDateBR, formatDay } from "@/lib/date-utils";
import { formatCentavosBRL } from "@/lib/reajuste-utils";

interface Props {
  empresaId: string | null;
  movimentacaoId?: string;
  onClose: () => void;
}

function Campo({ titulo, valor }: { titulo: string; valor: React.ReactNode }) {
  return <div className="min-w-0"><dt className="text-xs text-muted-foreground">{titulo}</dt><dd className="mt-1 break-words text-sm font-semibold tabular-nums">{valor === null || valor === undefined || valor === "" ? "Não informado" : valor}</dd></div>;
}

export function PrimeiraMensalidadeConsulta({ empresaId, movimentacaoId, onClose }: Props) {
  const consulta = useQuery({
    queryKey: ["primeira-mensalidade-consulta", empresaId, movimentacaoId],
    enabled: !!empresaId,
    queryFn: async () => {
      let mensalidade = supabase.from("financeiro_movimentacoes")
        .select("id, mes_referencia, periodo, tipo_cobranca, dia_emissao, data_vencimento, data_envio_nota, observacoes")
        .eq("empresa_id", empresaId!).eq("tipo_lancamento", "primeira_mensalidade");
      if (movimentacaoId) mensalidade = mensalidade.eq("id", movimentacaoId);
      const [empresa, financeiro] = await Promise.all([
        supabase.from("empresas").select("nome, razao_social, codigo_contrato, cnpj, data_implantacao, vidas, tipo_financeiro, data_emissao_fatura, data_vencimento_fatura, periodo_especifico_cobranca, periodo_cobranca_inicio, tem_coparticipacao, contrato_faixa_etaria, valor_enfermaria_centavos, valor_apartamento_centavos, observacao_padrao_financeiro").eq("id", empresaId!).single(),
        mensalidade.order("mes_referencia", { ascending: true }).order("id", { ascending: true }).limit(1).maybeSingle(),
      ]);
      if (empresa.error) throw empresa.error;
      if (financeiro.error) throw financeiro.error;
      return { empresa: empresa.data, financeiro: financeiro.data };
    },
  });
  const e = consulta.data?.empresa;
  const f = consulta.data?.financeiro;
  return <Dialog open={!!empresaId} onOpenChange={(open) => !open && onClose()}>
    <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto w-[calc(100%-2rem)]">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2"><Receipt className="h-5 w-5 text-primary" />Primeira mensalidade</DialogTitle>
        <DialogDescription>Consulta para o e-mail de confirmação de implantação. Nenhum dado será alterado.</DialogDescription>
      </DialogHeader>
      {consulta.isLoading && <div role="status" className="flex justify-center gap-2 py-10 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />Carregando primeira mensalidade...</div>}
      {consulta.isError && <div role="alert" className="rounded-xl border border-destructive/30 p-4"><p>Não foi possível consultar a primeira mensalidade.</p><Button variant="outline" className="mt-3" onClick={() => consulta.refetch()}>Tentar novamente</Button></div>}
      {e && !consulta.isError && <div className="space-y-4" data-testid="resumo-primeira-mensalidade">
        <section className="rounded-xl border border-primary/20 bg-primary/5 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Confirmação de implantação · Primeira mensalidade</p>
          <h2 className="mt-2 text-lg font-bold break-words">{e.razao_social || e.nome}</h2>
          <dl className="mt-4 grid grid-cols-2 gap-4">
            <Campo titulo="Contrato" valor={e.codigo_contrato} />
            <Campo titulo="CNPJ" valor={e.cnpj} />
            <Campo titulo="Data de implantação" valor={formatDateBR(e.data_implantacao)} />
            <Campo titulo="Vidas cadastradas" valor={e.vidas?.toLocaleString("pt-BR")} />
            <Campo titulo="Competência" valor={f?.mes_referencia?.slice(0, 7).split("-").reverse().join("/")} />
            <Campo titulo="Período de movimentação" valor={f?.periodo} />
            <Campo titulo="Dia de vencimento cadastrado" valor={e.data_vencimento_fatura != null ? formatDay(e.data_vencimento_fatura) : null} />
          </dl>
        </section>
        <section className="rounded-xl border p-5">
          <h3 className="mb-4 font-semibold">Dados da primeira mensalidade</h3>
          {!f ? <p className="text-sm text-muted-foreground">Nenhuma primeira mensalidade disponível para consulta. Abaixo estão apenas as configurações do contrato.</p> : <dl className="grid grid-cols-2 gap-4">
            <Campo titulo="Competência" valor={f.mes_referencia?.slice(0, 7).split("-").reverse().join("/")} />
            <Campo titulo="Período de movimentação" valor={f.periodo} />
            <Campo titulo="Tipo de cobrança" valor={f.tipo_cobranca} />
            <Campo titulo="Dia de emissão" valor={f.dia_emissao != null ? formatDay(f.dia_emissao) : null} />
            <Campo titulo="Vencimento" valor={f.data_vencimento ? formatDateBR(f.data_vencimento) : null} />
            <Campo titulo="Envio da nota" valor={f.data_envio_nota ? formatDateBR(f.data_envio_nota) : "Não enviado"} />
            {f.observacoes && <div className="col-span-2 whitespace-pre-wrap"><Campo titulo="Observações da primeira mensalidade" valor={f.observacoes} /></div>}
          </dl>}
        </section>
        <section className="rounded-xl border p-5">
          <h3 className="mb-4 font-semibold">Configurações financeiras do contrato</h3>
          <dl className="grid grid-cols-2 gap-4">
            <Campo titulo="Tipo financeiro" valor={e.tipo_financeiro} />
            <Campo titulo="Coparticipação" valor={e.tem_coparticipacao ? "Sim" : "Não"} />
            <Campo titulo="Dia de emissão cadastrado" valor={e.data_emissao_fatura != null ? formatDay(e.data_emissao_fatura) : null} />
            <Campo titulo="Dia de vencimento cadastrado" valor={e.data_vencimento_fatura != null ? formatDay(e.data_vencimento_fatura) : null} />
            <Campo titulo="Período específico de cobrança" valor={e.periodo_especifico_cobranca ? "Sim" : "Não"} />
            {e.periodo_especifico_cobranca && <Campo titulo="Início da cobrança" valor={e.periodo_cobranca_inicio ? formatDateBR(e.periodo_cobranca_inicio) : null} />}
            <Campo titulo="Valores por faixa etária" valor={e.contrato_faixa_etaria ? "Sim — consultar as faixas do contrato" : "Não"} />
            {!e.contrato_faixa_etaria && <><Campo titulo="Valor unitário · Enfermaria" valor={e.valor_enfermaria_centavos != null ? formatCentavosBRL(e.valor_enfermaria_centavos) : null} /><Campo titulo="Valor unitário · Apartamento" valor={e.valor_apartamento_centavos != null ? formatCentavosBRL(e.valor_apartamento_centavos) : null} /></>}
            {e.observacao_padrao_financeiro && <div className="col-span-2 whitespace-pre-wrap"><Campo titulo="Observação financeira do contrato" valor={e.observacao_padrao_financeiro} /></div>}
          </dl>
        </section>
      </div>}
      <DialogFooter><Button variant="outline" onClick={onClose}>Fechar</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}