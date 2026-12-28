import { memo, useLayoutEffect, useMemo, useRef, useState } from "react";
import { PrimeiraMensalidadeConsulta } from "@/components/empresas/PrimeiraMensalidadeConsulta";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { deveVirtualizarFinanceiro, montarItensFinanceiro } from "@/lib/financeiro-desempenho";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AnexosViewerDialog } from "@/components/dashboard/AnexosViewerDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pencil, Bell, Paperclip, ChevronDown, ChevronUp, History, Receipt, Loader2, Snowflake, Gift, TreePine, Eye } from "lucide-react";
import { GrupoTag } from "./GrupoTag";
import { FinanceiroScrollbar } from "./FinanceiroScrollbar";
import { cn } from "@/lib/utils";
import {
  type FinanceiroMovimentacao,
  type StatusFinanceiro,
  statusFinanceiroColor,
  labelStatusFinanceiro,
  deveExibirAutorFaturamento,
} from "@/lib/financeiro-utils";
import { formatDateBR, formatDay } from "@/lib/date-utils";
import { AnaliseExcelRow } from "./AnaliseExcelRow";
import type { AnaliseResultado, ComparacaoResultado, NotaOrfa } from "@/lib/excel-analysis-utils";
import { PrioridadeBadge } from "@/components/prioridade/PrioridadeBadge";
import { useOrbitEnvios, useOrbitEnviosRefresh, orbitEnvioKey } from "@/hooks/useOrbitEnvios";
import { Send } from "lucide-react";
import { useNavigate } from "react-router-dom";

export type FinanceiroRow = FinanceiroMovimentacao & {
  empresa_nome: string;
  empresa_codigo: string | null;
  empresa_cnpj: string | null;
  empresa_vidas?: number | null;
  periodo_corte: string;
  status: StatusFinanceiro;
  anexos_count: number;
  data_vencimento?: string | null;
  dia_emissao?: number | null;
  aguardando_nota_em?: string | null;
  enviado_por_nome?: string | null;
  faturamento_iniciado_por?: string | null;
  faturamento_iniciado_por_nome?: string | null;
  faturamento_iniciado_em?: string | null;
  /** Indica que existe ao menos um anexo originado de Reajuste/Cobrança Retroativa */
  retroativo?: boolean;
  aporte?: { numero: number; total: number; valor: number } | null;
  prioridade_maxima?: boolean;
  prioridade_intensa?: boolean;
  nao_reajustado?: boolean;
  /** Chave única por linha (id da movimentação + id do pagador, quando aplicável) */
  rowKey?: string;
  /** ID do pagador cadastrado (financeiro_pagadores.id) — quando a linha veio de expansão */
  pagador_id?: string | null;
  boleto_dda?: boolean | null;
  pagamento_via_deposito?: boolean;
  grupo_nome?: string | null;
  grupo_id?: string | null;
};


export interface PagadorCadastrado {
  id: string;
  empresa_id: string;
  nome_pagador: string;
  ativo: boolean;
}

interface Props {
  rows: FinanceiroRow[];
  onEdit: (row: FinanceiroRow) => void;
  onCobranca: (row: FinanceiroRow) => void;
  isLoading: boolean;
  expandedRowId: string | null;
  onToggleExpand: (row: FinanceiroRow) => void;
  onReanalisar?: (row: FinanceiroRow) => void;
  onGerarHistorico?: (row: FinanceiroRow, indice?: number) => void;
  onGerarHistoricoCoparticipacao?: (row: FinanceiroRow, indice?: number) => void;
  onGerarHistoricoComplemento?: (row: FinanceiroRow, indice?: number) => void;
  onGerarHistoricoRetroativo?: (row: FinanceiroRow, indice?: number) => void;
  onGerarHistoricoAporte?: (row: FinanceiroRow) => void;
  analiseResultados: Record<string, AnaliseResultado[]>;
  analiseLoading: Record<string, boolean>;
  analiseComparacoes?: Record<string, ComparacaoResultado[]>;
  analiseNotasOrfas?: Record<string, NotaOrfa[]>;
  readOnly?: boolean;
  onVisualizarGrupo?: (grupoId: string) => void;
}

const COL_COUNT = 14;

type AnexosDialogState = {
  empresaId: string;
  empresaNome: string;
  mesReferencia: string;
  periodo: string;
  movimentacaoId: string;
  faturamentoIniciadoEm: string | null;
  faturamentoIniciadoPorNome: string | null;
  faturamentoIniciadoPorId: string | null;
  permitirAnexosContrato: boolean;
};

type AcoesLinha = {
  abrirEditarEmpresa: (empresaId?: string | null) => void;
  onVisualizarGrupo?: (grupoId: string) => void;
  abrirAnexos: (dados: AnexosDialogState) => void;
  abrirPrimeiraMensalidade: (row: FinanceiroRow) => void;
  onEdit: (row: FinanceiroRow) => void;
  onToggleExpand: (row: FinanceiroRow) => void;
  onCobranca: (row: FinanceiroRow) => void;
};

type LinhaProps = {
  medir?: (el: HTMLTableRowElement | null) => void;
  index: number;
  row: FinanceiroRow;
  isOverdue: boolean;
  isExpanded: boolean;
  orbit: any;
  readOnly: boolean;
  primeiraMovimentacao: boolean;
  acoes: AcoesLinha;
};

/** Linha memorizada: na rolagem só as linhas que entram na tela são renderizadas. */
const LinhaFinanceiro = memo(function LinhaFinanceiro({ medir, index, row, isOverdue, isExpanded, orbit, readOnly, primeiraMovimentacao, acoes }: LinhaProps) {
  return (
                  <TableRow
                    ref={medir}
                    data-index={index}
                    className={cn(
                      isOverdue && "bg-destructive/5 border-l-2 border-l-destructive",
                      row.status === "Em faturamento" &&
                        "bg-blue-50/70 dark:bg-blue-500/10 border-l-4 border-l-blue-500",
                      row.nao_reajustado &&
                        "!bg-stone-200/60 hover:!bg-stone-200/80 dark:!bg-stone-100/10 dark:hover:!bg-stone-100/15 border-l-[3px] !border-l-stone-500 dark:!border-l-stone-300",
                    )}
                  >

                    <TableCell
                      className={cn("font-medium", !readOnly && "cursor-pointer select-none")}
                      onDoubleClick={() => acoes.abrirEditarEmpresa(row.empresa_id)}
                      title={!readOnly ? "Clique duas vezes para editar a empresa" : undefined}
                    >
                      <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-2">
                          <div className="flex flex-col items-start gap-1">
                            {row.prioridade_maxima && <PrioridadeBadge variant="compact" intense={!!row.prioridade_intensa} />}
                            {row.nao_reajustado && (
                              <span
                                title="Empresa com 'Não reajustado' ativo"
                                className="inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide border border-stone-400/60 bg-stone-200 text-stone-700 dark:bg-stone-100/15 dark:text-stone-300 dark:border-stone-400/40"
                              >
                                N. REAJUSTADO
                              </span>
                            )}
                          </div>
                          <span className="truncate max-w-[200px]">{row.empresa_nome}</span>
                          {row.cobranca_registrada && (
                            <Badge variant="outline" className="text-warning border-warning/50 text-[10px] px-1.5 py-0 h-5">
                              <Bell className="h-2.5 w-2.5 mr-1" />
                              Cobrança
                            </Badge>
                          )}
                          {row.retroativo && (
                            <Badge variant="outline" className="text-info border-info/50 text-[10px] px-1.5 py-0 h-5">
                              <History className="h-2.5 w-2.5 mr-1" />
                              Retroativo
                            </Badge>
                          )}
                          {row.aporte && (
                            <Badge
                              variant="outline"
                              className="text-info border-info/50 text-[10px] px-1.5 py-0 h-5"
                              title={`Parcela ${row.aporte.numero}/${row.aporte.total} — ${row.aporte.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}`}
                            >
                              <History className="h-2.5 w-2.5 mr-1" />
                              Aporte {String(row.aporte.numero).padStart(2, "0")}/{String(row.aporte.total).padStart(2, "0")}
                            </Badge>
                          )}
                          {(row.status === "Nota emitida" || row.status === "Enviada") && !row.pagamento_via_deposito && (
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-[10px] px-1.5 py-0 h-5",
                                row.boleto_dda
                                  ? "text-success border-success/50"
                                  : "text-warning border-warning/50",
                              )}
                              title={row.boleto_dda ? "Boleto disponível no DDA" : "Boleto pendente"}
                            >
                              <Receipt className="h-2.5 w-2.5 mr-1" />
                              {row.boleto_dda ? "DDA OK" : "DDA"}
                            </Badge>
                          )}
                          {(row as any).tipo_lancamento === "primeira_mensalidade" && (
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5 border-primary/50 text-primary">
                              Primeira Mensalidade
                            </Badge>
                          )}
                          {((row as any).tipo_lancamento === "normal" || !(row as any).tipo_lancamento) &&
                            primeiraMovimentacao && (
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5 border-info/50 text-info">
                                Primeira Movimentação
                              </Badge>
                            )}
                          {(row as any).tipo_lancamento === "fechamento_periodo" && (
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5 border-info/50 text-info">
                              Fechamento do Período
                            </Badge>
                          )}
                        </div>
                        {(row.grupo_nome || orbit) && (
                          <div className="flex items-center gap-2 flex-wrap">
                            {row.grupo_nome && (
                              <GrupoTag empresaId={row.empresa_id} grupoNome={row.grupo_nome} onVisualizarGrupo={acoes.onVisualizarGrupo} />
                            )}
                            {orbit && (
                              <span
                                className="inline-flex items-center gap-1 text-[10px] text-primary/90 w-fit"
                                title={`Enviado ao Orbit para ${orbit.orbit_user} em ${formatDateBR(orbit.enviado_em)}`}
                              >
                                <Send className="h-2.5 w-2.5" />
                                <span className="font-medium">Orbit:</span>
                                <span className="truncate max-w-[140px]">{orbit.orbit_user}</span>
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground text-center">
                      {row.empresa_codigo || "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground text-center">
                      {row.empresa_cnpj || "—"}
                    </TableCell>
                    <TableCell className="text-sm text-center">
                      {row.empresa_vidas != null ? row.empresa_vidas.toLocaleString("pt-BR") : "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap text-center">
                      {row.periodo_corte}
                    </TableCell>
                    <TableCell className="text-sm text-center">{row.responsavel || "—"}</TableCell>
                    <TableCell className="text-sm text-center">
                      {row.tipo_cobranca || <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-sm whitespace-nowrap text-center">
                      {row.dia_emissao
                        ? `Emissão dia ${String(row.dia_emissao).padStart(2, "0")}`
                        : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex flex-col items-center gap-0.5">
                        <Badge className={cn("text-xs gap-1", statusFinanceiroColor(row.status))}>
                          {row.status === "Em faturamento" && (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          )}
                          {(row.status === "Pendente" || row.status === "Aguardando nota" || row.status === "Fora do prazo") && (
                            <Snowflake className="natal-only h-3 w-3 shrink-0" aria-hidden="true" />
                          )}
                          {(row.status === "Nota emitida" || row.status === "Aguardando validação" || row.status === "Aguardando faturamento") && (
                            <Gift className="natal-only h-3 w-3 shrink-0" aria-hidden="true" />
                          )}
                          {(row.status === "Enviada" || row.status === "Faturado") && (
                            <TreePine className="natal-only h-3 w-3 shrink-0" aria-hidden="true" />
                          )}
                          {labelStatusFinanceiro(row.status)}
                        </Badge>
                        {deveExibirAutorFaturamento(row.status) && row.faturamento_iniciado_por_nome && (
                          <span className="text-[10px] text-blue-600 dark:text-blue-300 leading-tight">
                            por {row.faturamento_iniciado_por_nome}
                          </span>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="text-sm text-center">
                      {row.enviado_por_nome || <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-sm text-center">{formatDateBR(row.data_envio_nota)}</TableCell>
                    <TableCell className="text-sm text-center" title={formatDateBR(row.data_vencimento)}>
                      {formatDay(row.data_vencimento)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 gap-1 text-sm text-muted-foreground hover:text-foreground"
                        onClick={() =>
                          acoes.abrirAnexos({
                            empresaId: row.empresa_id,
                            empresaNome: row.empresa_nome,
                            mesReferencia: row.mes_referencia,
                            periodo: row.periodo,
                            movimentacaoId: row.id,
                            faturamentoIniciadoEm: row.faturamento_iniciado_em ?? null,
                            faturamentoIniciadoPorNome: row.faturamento_iniciado_por_nome ?? null,
                            faturamentoIniciadoPorId: row.faturamento_iniciado_por ?? null,
                            permitirAnexosContrato:
                              (row as any).tipo_lancamento === "primeira_mensalidade" ||
                              !primeiraMovimentacao,
                          })
                        }

                        title="Ver anexos"
                      >
                        <Paperclip className="h-3 w-3" />
                        {row.anexos_count}
                      </Button>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-center gap-1">
                        {row.tipo_lancamento === "primeira_mensalidade" && <Button variant="ghost" size="icon" className="h-8 w-8" title="Visualizar primeira mensalidade" aria-label={`Visualizar primeira mensalidade de ${row.empresa_nome}`} onClick={() => acoes.abrirPrimeiraMensalidade(row)}><Eye className="h-3.5 w-3.5" /></Button>}
                        {!readOnly && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => acoes.onEdit(row)}
                            title="Editar"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => acoes.onToggleExpand(row)}
                          title="Analisar Excel"
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
  );
});


export function FinanceiroTable({
  rows,
  onEdit,
  onCobranca,
  isLoading,
  expandedRowId,
  onToggleExpand,
  onReanalisar,
  onGerarHistorico,
  onGerarHistoricoCoparticipacao,
  onGerarHistoricoComplemento,
  onGerarHistoricoRetroativo,
  onGerarHistoricoAporte,
  analiseResultados,
  analiseLoading,
  analiseComparacoes,
  analiseNotasOrfas,
  readOnly = false,
  onVisualizarGrupo,
}: Props) {
  const navigate = useNavigate();
  const [consultaPrimeira, setConsultaPrimeira] = useState<FinanceiroRow | null>(null);
  const abrirEditarEmpresa = (empresaId?: string | null) => {
    if (!empresaId || readOnly) return;
    navigate(`/empresas?editar=${empresaId}`);
  };
  const [anexosDialog, setAnexosDialog] = useState<{
    empresaId: string;
    empresaNome: string;
    mesReferencia: string;
    periodo: string;
    movimentacaoId: string;
    faturamentoIniciadoEm: string | null;
    faturamentoIniciadoPorNome: string | null;
    faturamentoIniciadoPorId: string | null;
    permitirAnexosContrato: boolean;
  } | null>(null);

  // Empresas/competências que possuem linha de "Primeira mensalidade":
  // nesses casos os anexos de implantação (Contrato) aparecem SÓ nessa linha.
  const empresasComPrimeiraMensalidade = new Set(
    rows
      .filter((r: any) => r.tipo_lancamento === "primeira_mensalidade")
      .map((r: any) => `${r.empresa_id}|${r.mes_referencia}`),
  );

  const { data: orbitMap } = useOrbitEnvios();
  useOrbitEnviosRefresh();





  const tableCardRef = useRef<HTMLDivElement>(null);
  // Ações estáveis que sempre chamam os manipuladores mais recentes (evita re-render de todas as linhas).
  const ultimos = useRef({ abrirEditarEmpresa, onVisualizarGrupo, onEdit, onToggleExpand, onCobranca });
  ultimos.current = { abrirEditarEmpresa, onVisualizarGrupo, onEdit, onToggleExpand, onCobranca };
  const temGrupo = !!onVisualizarGrupo;
  const acoes = useMemo<AcoesLinha>(() => ({
    abrirEditarEmpresa: (id) => ultimos.current.abrirEditarEmpresa(id),
    onVisualizarGrupo: temGrupo ? (g) => ultimos.current.onVisualizarGrupo?.(g) : undefined,
    abrirAnexos: (dados) => setAnexosDialog(dados),
    abrirPrimeiraMensalidade: (row) => setConsultaPrimeira(row),
    onEdit: (r) => ultimos.current.onEdit(r),
    onToggleExpand: (r) => ultimos.current.onToggleExpand(r),
    onCobranca: (r) => ultimos.current.onCobranca(r),
  }), [temGrupo]);
  const tbodyRef = useRef<HTMLTableSectionElement>(null);

  // Itens sempre derivados da totalidade das linhas recebidas (filtros/ordenação já aplicados).
  const itens = montarItensFinanceiro(rows, expandedRowId);
  const virtualizar = !isLoading && deveVirtualizarFinanceiro(rows.length);
  const [scrollMargin, setScrollMargin] = useState(0);
  useLayoutEffect(() => {
    if (!virtualizar) return;
    const atualizar = () => {
      const el = tbodyRef.current;
      if (!el) return;
      const topo = Math.round(el.getBoundingClientRect().top + window.scrollY);
      setScrollMargin((anterior) => (Math.abs(anterior - topo) > 1 ? topo : anterior));
    };
    atualizar();
    const observer = new ResizeObserver(atualizar);
    observer.observe(document.body);
    window.addEventListener("resize", atualizar);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", atualizar);
    };
  }, [virtualizar]);
  const virtualizer = useWindowVirtualizer({
    count: virtualizar ? itens.length : 0,
    estimateSize: (i) => (itens[i]?.tipo === "analise" ? 420 : 58),
    overscan: 12,
    scrollMargin,
    getItemKey: (i) => itens[i]?.chave ?? i,
  });
  const virtuais = virtualizar ? virtualizer.getVirtualItems() : [];
  const itensVisiveis = virtualizar
    ? virtuais.map((v) => ({ item: itens[v.index], index: v.index })).filter((v) => !!v.item)
    : itens.map((item, index) => ({ item, index }));
  const paddingTop = virtuais.length ? virtuais[0].start - scrollMargin : 0;
  const paddingBottom = virtuais.length ? virtualizer.getTotalSize() - (virtuais[virtuais.length - 1].end - scrollMargin) : 0;

  return (
    <>
      <div ref={tableCardRef} className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="natal-only natal-empresas-faixa" aria-hidden="true">
          {(["esquerda", "direita"] as const).map((canto) => (
            <svg key={canto} className={`natal-empresas-ramo natal-empresas-ramo-${canto}`} viewBox="0 0 100 32" focusable="false">
              <path className="natal-periodo-fio" d="M3 24Q48 4 97 17" />
              <path className="natal-periodo-ramo" d="m13 20-7-10m16 7-4-11m14 8-1-11m12 9 3-10m8 10 7-9m4 10 10-8m1 11 11-7M18 18l-5 10m15-13-1 12m12-14 5 12m7-13 7 10m6-9 9 10m4-8 11 8" />
              <path className="natal-periodo-laco" d="M45 17Q26 4 29 21Q33 31 45 17Q63 3 62 20Q60 29 45 17M43 19l-5 11 8-4 7 4-6-11Z" />
              <circle className="natal-periodo-bola" cx="73" cy="21" r="4" />
              <circle className="natal-periodo-bola" cx="79" cy="16" r="3" />
            </svg>
          ))}
          <span className="natal-empresas-trilha" />
          <svg className="natal-empresas-treno" viewBox="0 0 82 36" focusable="false">
            <path className="natal-empresas-patim" d="M9 31h58q10 0 11-8M20 26v5M57 26v5" />
            <path className="natal-periodo-laco" d="M8 17h43q10 0 14-9h7q-2 19-19 19H24Q12 27 8 17Z" />
            <rect className="natal-periodo-bola-dourada" x="17" y="6" width="18" height="14" rx="1" />
            <path className="natal-empresas-fita" d="M25 6v14M17 12h18" />
            <rect className="natal-empresas-presente" x="36" y="10" width="16" height="11" rx="1" />
            <path className="natal-empresas-fita" d="M44 10v11M36 15h16" />
            <path className="natal-periodo-laco" d="M25 6Q12-3 17 5h16Q35-3 25 6Z" />
            <path className="natal-periodo-estrela" d="m73 0 1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" />
          </svg>
        </div>
        <Table>
        <TableHeader>
          <TableRow className="bg-accent/20 hover:bg-accent/20">
            <TableHead className="font-semibold">Empresa</TableHead>
            
            <TableHead className="font-semibold">Contrato</TableHead>
            <TableHead className="font-semibold">CNPJ</TableHead>
            <TableHead className="font-semibold">Número de vidas</TableHead>
            <TableHead className="font-semibold">PERÍODO DE MOVIMENTAÇÃO</TableHead>
            <TableHead className="font-semibold">Responsável</TableHead>
            <TableHead className="font-semibold">TIPO DE MOVIMENTAÇÃO</TableHead>
            <TableHead className="font-semibold">Emissão</TableHead>
            <TableHead className="font-semibold">Status</TableHead>
            <TableHead className="font-semibold">Usuário</TableHead>
            <TableHead className="font-semibold">Envio nota</TableHead>
            <TableHead className="font-semibold">Vencimento</TableHead>
            <TableHead className="font-semibold">Anexos</TableHead>
            <TableHead className="font-semibold">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody ref={tbodyRef} data-virtualizada={virtualizar ? "sim" : "nao"}>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={COL_COUNT} className="text-center text-muted-foreground py-12">
                Carregando...
              </TableCell>
            </TableRow>
          ) : rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={COL_COUNT} className="text-center text-muted-foreground py-12">
                Nenhuma movimentação encontrada para os filtros atuais.
              </TableCell>
            </TableRow>
          ) : (
            <>
            {virtualizar && paddingTop > 0 && (
              <tr aria-hidden="true" data-espaco-virtual="topo"><td colSpan={COL_COUNT} style={{ height: paddingTop, padding: 0, border: 0 }} /></tr>
            )}
            {itensVisiveis.map(({ item, index }) => {
              const row = item.row;
              const medir = virtualizar ? virtualizer.measureElement : undefined;
              const isOverdue = !row.dentro_prazo && !row.data_envio_nota;
              const rowKey = row.rowKey ?? row.id;
              const isExpanded = expandedRowId === rowKey;
              const orbitComp = String(row.mes_referencia ?? "").slice(0, 7);
              const orbit =
                orbitMap?.get(orbitEnvioKey(orbitComp, row.empresa_nome, row.empresa_codigo)) ??
                orbitMap?.get(orbitEnvioKey(orbitComp, row.empresa_nome, null));
              if (item.tipo === "analise") {
                return (
                    <AnaliseExcelRow
                      key={item.chave}
                      rowRef={medir}
                      dataIndex={index}
                      colSpan={COL_COUNT}
                      isLoading={!!(analiseLoading[rowKey] || analiseLoading[row.id])}
                      resultados={analiseResultados[rowKey] ?? analiseResultados[row.id] ?? null}
                      comparacoes={analiseComparacoes?.[rowKey] ?? analiseComparacoes?.[row.id] ?? null}
                      onReanalisar={onReanalisar ? () => onReanalisar(row) : undefined}
                      onGerarHistorico={onGerarHistorico ? (indice) => onGerarHistorico(row, indice) : undefined}
                      onGerarHistoricoCoparticipacao={onGerarHistoricoCoparticipacao ? (indice) => onGerarHistoricoCoparticipacao(row, indice) : undefined}
                      onGerarHistoricoComplemento={onGerarHistoricoComplemento ? (indice) => onGerarHistoricoComplemento(row, indice) : undefined}
                      onGerarHistoricoRetroativo={onGerarHistoricoRetroativo ? (indice) => onGerarHistoricoRetroativo(row, indice) : undefined}
                      onGerarHistoricoAporte={onGerarHistoricoAporte ? () => onGerarHistoricoAporte(row) : undefined}
                      aporte={row.aporte ?? null}
                      contexto={{
                        empresaNome: row.empresa_nome,
                        empresaCnpj: row.empresa_cnpj,
                        competencia: row.mes_referencia,
                        periodo: row.periodo,
                        nomeExcel: (analiseResultados[rowKey] ?? analiseResultados[row.id] ?? [])[0]?.pagador ? "Excel anexado" : null,
                        temPdf: !!(analiseComparacoes?.[rowKey] ?? analiseComparacoes?.[row.id] ?? [])?.some((c: any) => c?.arquivoPdf),
                        tipoAnalise: (row as any).tipo_analise ?? "normal",
                      }}
                    />
                );
              }
              return (
                <LinhaFinanceiro
                  key={item.chave}
                  medir={medir}
                  index={index}
                  row={row}
                  isOverdue={isOverdue}
                  isExpanded={isExpanded}
                  orbit={orbit}
                  readOnly={readOnly}
                  primeiraMovimentacao={empresasComPrimeiraMensalidade.has(`${row.empresa_id}|${row.mes_referencia}`)}
                  acoes={acoes}
                />
              );
            })}
            {virtualizar && paddingBottom > 0 && (
              <tr aria-hidden="true" data-espaco-virtual="fim"><td colSpan={COL_COUNT} style={{ height: paddingBottom, padding: 0, border: 0 }} /></tr>
            )}
            </>
          )}
        </TableBody>
      </Table>

      <AnexosViewerDialog
        open={!!anexosDialog}
        onOpenChange={(v) => !v && setAnexosDialog(null)}
        empresaId={anexosDialog?.empresaId ?? null}
        empresaNome={anexosDialog?.empresaNome ?? ""}
        mesReferencia={anexosDialog?.mesReferencia ?? ""}
        periodo={anexosDialog?.periodo ?? ""}
        movimentacaoId={anexosDialog?.movimentacaoId ?? null}
        faturamentoIniciadoEm={anexosDialog?.faturamentoIniciadoEm ?? null}
        faturamentoIniciadoPorNome={anexosDialog?.faturamentoIniciadoPorNome ?? null}
        faturamentoIniciadoPorId={anexosDialog?.faturamentoIniciadoPorId ?? null}
        permitirAnexosContrato={anexosDialog?.permitirAnexosContrato ?? true}

      />

      </div>
      <FinanceiroScrollbar alvo={tableCardRef} />
      <PrimeiraMensalidadeConsulta empresaId={consultaPrimeira?.empresa_id ?? null} movimentacaoId={consultaPrimeira?.id} onClose={() => setConsultaPrimeira(null)} />
    </>
  );
}
