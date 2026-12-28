import { anexoCompartilhavelNoGrupo } from "@/lib/financeiro-utils";
import { SigaLoading } from "@/components/SigaLoading";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Navigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useSessionState } from "@/hooks/useSessionState";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MultiSelectFilter } from "@/components/ui/multi-select-filter";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "@/components/ui/context-menu";
import { EnviarOrbitDialog } from "@/components/financeiro/EnviarOrbitDialog";
import { Search, Bell, RefreshCw, Download, Upload, History, Users, X, Loader2, Building2, Send, FileText } from "lucide-react";
import { RelatorioAnaliseDialog } from "@/components/financeiro/RelatorioAnaliseDialog";
import { toast } from "sonner";
import ExcelJS from "exceljs";
import {
  sha256Hex,
  salvarAnalise,
  listarAnalisesComErro,
} from "@/lib/financeiro-analise-cache";
import { HistoricoAnalisesDialog } from "@/components/financeiro/HistoricoAnalisesDialog";
import { RegrasEmpresariaisDialog } from "@/components/financeiro/RegrasEmpresariaisDialog";
import { getForceGroupByNamePatterns } from "@/lib/regras-empresariais";
import { periodoDaDataCorte, isPrioridadeAlertaIntenso } from "@/lib/movimentacao-utils";
import { selecionarResultadoHistorico } from "@/lib/financeiro-apresentacao";
import { aplicarOffsetCompetencia } from "@/lib/historico-utils";
import { correspondeFiltroEmissao, montarOpcoesFiltroEmissao } from "@/lib/financeiro-filtro-emissao";
import { identificarContratoDoAnexo, type ContratoAlvo } from "@/lib/anexo-contrato-match";
import { formatDateBR, calcularPeriodoCobranca, formatPeriodoCobranca } from "@/lib/date-utils";

import { KpiCards } from "@/components/financeiro/KpiCards";
import { FormatarFaturamentoCard } from "@/components/financeiro/FormatarFaturamentoCard";
import { StatusChart } from "@/components/financeiro/StatusChart";
import { PeriodSummary } from "@/components/financeiro/PeriodSummary";
import { FinanceiroTable, type FinanceiroRow } from "@/components/financeiro/FinanceiroTable";
import { CLASSE_SEM_ANIMACOES, devePausarAnimacoesFinanceiro } from "@/lib/financeiro-desempenho";
import { useEmpresaGrupoMap, useGruposFinanceirosAtivos } from "@/hooks/useGrupoFinanceiro";
import { EditarMovimentacaoDialog } from "@/components/financeiro/EditarMovimentacaoDialog";
import { CobrancaDialog } from "@/components/financeiro/CobrancaDialog";
import { ImportPagadoresDialog } from "@/components/financeiro/ImportPagadoresDialog";
import { GerarHistoricoDialog } from "@/components/financeiro/GerarHistoricoDialog";
import { ReajusteCobrancaRetroativa } from "@/components/financeiro/ReajusteCobrancaRetroativa";
import { useFinanceiroRealtime } from "@/hooks/useFinanceiroRealtime";

import {
  type FinanceiroMovimentacao,
  PERIODOS_FIN,
  calcularStatusFinanceiro,
  contarContratosPorStatus,
  contarPagadoresPorStatus,
  type StatusFinanceiro,
  getCurrentMesReferencia,
  formatMesReferencia,
  getMesesOptions,
  labelStatusFinanceiro,
  anexoAlteraStatus,
  anexoEntraAnalise,
  selecionarAnexosAnalise,
} from "@/lib/financeiro-utils";

const STATUS_OPTIONS: StatusFinanceiro[] = [
  "Enviada",
  "Nota emitida",
  "Faturado",
  "Aguardando validação",
  "Aguardando faturamento",
  "Em faturamento",
  "Aguardando nota",
  "Pendente",
];


export default function Financeiro() {
  // Pausa animações contínuas do tema natalino apenas enquanto o Financeiro está aberto.
  useEffect(() => {
    if (!devePausarAnimacoesFinanceiro()) return;
    const raiz = document.documentElement;
    raiz.classList.add(CLASSE_SEM_ANIMACOES);
    return () => raiz.classList.remove(CLASSE_SEM_ANIMACOES);
  }, []);

  const { user, loading, isAdmin, isFinanceiro, isComum, isViewOnly } = useAuth();
  const canManageFinanceiro = isAdmin || isFinanceiro;
  const canViewFinanceiro = canManageFinanceiro || isComum || isViewOnly;
  const queryClient = useQueryClient();
  const { data: empresaGrupoMap } = useEmpresaGrupoMap();
  const { data: gruposAtivos } = useGruposFinanceirosAtivos();

  const [mes, setMes] = useSessionState<string>("financeiro:mes", () => getCurrentMesReferencia());
  const [busca, setBusca] = useSessionState<string>("financeiro:busca", "");
  const [filtroStatus, setFiltroStatus] = useSessionState<string[]>("financeiro:filtroStatusList", []);
  const [filtroTipo, setFiltroTipo] = useSessionState<string[]>("financeiro:filtroTipoList", []);
  const [filtroEmissao, setFiltroEmissao] = useSessionState<string[]>("financeiro:filtroEmissaoList", []);
  const [filtroPeriodo, setFiltroPeriodo] = useSessionState<string | null>("financeiro:filtroPeriodo", null);
  const [filtroAnexadoPor, setFiltroAnexadoPor] = useSessionState<string | null>("financeiro:filtroAnexadoPor", null);
  const [filtroTipoAnexo, setFiltroTipoAnexo] = useSessionState<string | null>("financeiro:filtroTipoAnexo", null);
  const [filtroGrupo, setFiltroGrupo] = useSessionState<string | null>("financeiro:filtroGrupo", null);
  const [ordenacao, setOrdenacao] = useSessionState<string>("financeiro:ordenacao", "envio_desc");
  const [somenteOverdue, setSomenteOverdue] = useSessionState<boolean>("financeiro:somenteOverdue", false);
  const [isExportingAuditoria, setIsExportingAuditoria] = useState(false);

  const [editing, setEditing] = useState<FinanceiroMovimentacao | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [cobOpen, setCobOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [expandedRowId, setExpandedRowId] = useSessionState<string | null>("financeiro:expandedRowId", null);
  const [importPagadoresOpen, setImportPagadoresOpen] = useState(false);
  const [analiseResultados, setAnaliseResultados] = useState<Record<string, import("@/lib/excel-analysis-utils").AnaliseResultado[]>>({});
  const [analiseComparacoes, setAnaliseComparacoes] = useState<Record<string, import("@/lib/excel-analysis-utils").ComparacaoResultado[]>>({});
  const [analiseLoading, setAnaliseLoading] = useState<Record<string, boolean>>({});
  const [analiseNotasOrfas, setAnaliseNotasOrfas] = useState<Record<string, import("@/lib/excel-analysis-utils").NotaOrfa[]>>({});
  // Cache de análise no nível do contrato (chave = financeiro_movimentacoes.id).
  // O resultado bruto é compartilhado entre a linha-mãe e todas as linhas de pagadores/substipulantes.
  const anexosSigPorLinha = useRef<Map<string, string>>(new Map());
  const analisesEmAndamento = useRef<Set<string>>(new Set());
  const motherAnalysisCache = useRef<Map<string, {
    key: string;
    resultados: import("@/lib/excel-analysis-utils").AnaliseResultado[];
    comparacoes: import("@/lib/excel-analysis-utils").ComparacaoResultado[];
    notasOrfas: import("@/lib/excel-analysis-utils").NotaOrfa[];
    temXls: boolean;
  }>>(new Map());
  const [historicoOpen, setHistoricoOpen] = useState(false);
  const [regrasEmpresariaisOpen, setRegrasEmpresariaisOpen] = useState(false);
  const [historicoIndice, setHistoricoIndice] = useState<number | undefined>();
  const [historicoCopIndice, setHistoricoCopIndice] = useState<number | undefined>();
  const [historicoCompIndice, setHistoricoCompIndice] = useState<number | undefined>();
  const [historicoRetroIndice, setHistoricoRetroIndice] = useState<number | undefined>();
  const [historicoRow, setHistoricoRow] = useState<FinanceiroRow | null>(null);
  const [historicoDialogOpen, setHistoricoDialogOpen] = useState(false);
  const [historicoCopRow, setHistoricoCopRow] = useState<FinanceiroRow | null>(null);
  const [historicoCopDialogOpen, setHistoricoCopDialogOpen] = useState(false);
  const [historicoCompRow, setHistoricoCompRow] = useState<FinanceiroRow | null>(null);
  const [historicoCompDialogOpen, setHistoricoCompDialogOpen] = useState(false);

  // Realtime exclusivo da aba Financeiro — refetch incremental por linha,
  // sem reload, sem reset de filtros/estado. Cleanup automático ao sair.
  const { pendingCount, applyPending } = useFinanceiroRealtime({
    enabled: !!user && canViewFinanceiro,
    mesReferencia: mes,
  });

  // Movimentações financeiras do mês + dados de empresa via consulta separada
  const { data: financeiroRaw = [], isLoading } = useQuery({
    queryKey: ["financeiro", mes],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("financeiro_movimentacoes")
        .select("*")
        .eq("mes_referencia", mes)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user && canViewFinanceiro,
  });

  const empresaIds = useMemo(
    () => Array.from(new Set(financeiroRaw.map((f) => f.empresa_id))),
    [financeiroRaw],
  );

  // Cobranças retroativas cadastradas para a competência (independente de anexo).
  const { data: retroativasInfo = { porMov: new Set<string>(), porEmpresa: new Set<string>() } } = useQuery({
    queryKey: ["financeiro-retroativas", mes, empresaIds.sort().join(",")],
    queryFn: async () => {
      const porMov = new Set<string>();
      const porEmpresa = new Set<string>();
      if (empresaIds.length === 0) return { porMov, porEmpresa };
      const { data, error } = await supabase
        .from("cobrancas_retroativas")
        .select("empresa_id, competencia, financeiro_movimentacao_id")
        .eq("competencia", mes)
        .in("empresa_id", empresaIds);
      if (error) throw error;
      (data || []).forEach((r: any) => {
        if (r.financeiro_movimentacao_id) porMov.add(r.financeiro_movimentacao_id);
        if (r.empresa_id) porEmpresa.add(r.empresa_id);
      });
      return { porMov, porEmpresa };
    },
    enabled: !!user && canViewFinanceiro && empresaIds.length > 0,
  });

  // Arquivos de Reajuste / Retroativo cadastrados na competência (aba Arquivos /
  // tela de Reajuste e Cobrança Retroativa). Mesmo sem vínculo com a movimentação,
  // o chip deve aparecer na competência em que a cobrança está registrada.
  const { data: arquivosReajusteInfo = { porMov: new Set<string>(), porEmpresa: new Set<string>() } } = useQuery({
    queryKey: ["financeiro-arquivos-reajuste", mes, empresaIds.sort().join(",")],
    queryFn: async () => {
      const porMov = new Set<string>();
      const porEmpresa = new Set<string>();
      if (empresaIds.length === 0) return { porMov, porEmpresa };
      const { data, error } = await supabase
        .from("financeiro_arquivos")
        .select("empresa_id, financeiro_movimentacao_id, categoria, competencia")
        .eq("competencia", mes)
        .in("categoria", ["Reajuste", "Retroativo"])
        .in("empresa_id", empresaIds);
      if (error) throw error;
      (data || []).forEach((r: any) => {
        if (r.financeiro_movimentacao_id) porMov.add(r.financeiro_movimentacao_id);
        if (r.empresa_id) porEmpresa.add(r.empresa_id);
      });
      return { porMov, porEmpresa };
    },
    enabled: !!user && canViewFinanceiro && empresaIds.length > 0,
  });

  // Parcelas de Aporte na competência (aba Arquivos → categoria "Aporte")
  const { data: aportesPorEmpresa = {} as Record<string, { numero: number; total: number; valor: number }> } = useQuery({
    queryKey: ["financeiro-aportes", "competencia", mes, empresaIds.sort().join(",")],
    queryFn: async () => {
      const out: Record<string, { numero: number; total: number; valor: number }> = {};
      if (empresaIds.length === 0) return out;
      const { data, error } = await supabase
        .from("financeiro_aporte_parcelas")
        .select("empresa_id, numero, valor, financeiro_aportes(parcelas)")
        .eq("competencia", mes)
        .in("empresa_id", empresaIds);
      if (error) throw error;
      (data || []).forEach((r: any) => {
        out[r.empresa_id] = { numero: r.numero, total: r.financeiro_aportes?.parcelas ?? r.numero, valor: Number(r.valor) };
      });
      return out;
    },
    enabled: !!user && canViewFinanceiro && empresaIds.length > 0,
  });

  const { data: empresasMap = {}, isLoading: empresasLoading } = useQuery({
    queryKey: ["financeiro-empresas", empresaIds.sort().join(",")],
    queryFn: async () => {
      if (empresaIds.length === 0) return {};
      const { data, error } = await supabase
        .from("empresas")
        .select("id, nome, codigo_contrato, cnpj, tipo_movimentacao, periodo_movimentacao, data_corte, status_empresa, data_rescisao, contrato_suspenso, pagamento_via_deposito, vidas, nao_faturado_financeiro, exige_po_pc, periodo_especifico_cobranca, periodo_cobranca_inicio, prioridade_maxima_id, responsavel_contrato, responsavel_user_id, nao_reajustado, aguarda_faturamento_excel")
        .in("id", empresaIds);
      if (error) throw error;
      // Mesma regra da aba Empresas: nome do usuário vinculado, senão o texto do contrato.
      const userIds = Array.from(new Set((data as any[]).map((e) => e.responsavel_user_id).filter(Boolean)));
      const nomesUsuarios: Record<string, string> = {};
      if (userIds.length > 0) {
        const { data: profs } = await supabase.from("profiles").select("user_id, display_name").in("user_id", userIds);
        (profs || []).forEach((p: any) => { if (p.display_name) nomesUsuarios[p.user_id] = p.display_name; });
      }
      const map: Record<string, {
        nome: string;
        codigo: string | null;
        cnpj: string | null;
        vidas: number | null;
        tipo_movimentacao: string | null;
        periodo_movimentacao: string | null;
        data_corte: number | null;
        ativa: boolean;
        pagamento_via_deposito: boolean;
        nao_faturado_financeiro: boolean;
        exige_po_pc: boolean;
        aguarda_faturamento_excel: boolean;
        periodo_especifico_cobranca: boolean;
        periodo_cobranca_inicio: string | null;
        prioridade_maxima: boolean;
        nao_reajustado: boolean;
        responsavel_contrato: string | null;
      }> = {};
      data.forEach((e: any) => {
        const statusOk = (e.status_empresa ?? "Ativa") === "Ativa";
        const ativa = statusOk && !e.data_rescisao && !e.contrato_suspenso;
        map[e.id] = {
          nome: e.nome,
          codigo: e.codigo_contrato,
          cnpj: e.cnpj,
          vidas: e.vidas ?? 0,
          tipo_movimentacao: e.tipo_movimentacao ?? null,
          periodo_movimentacao: e.periodo_movimentacao ?? null,
          data_corte: e.data_corte ?? null,
          ativa,
          pagamento_via_deposito: !!e.pagamento_via_deposito,
          nao_faturado_financeiro: !!e.nao_faturado_financeiro,
          exige_po_pc: !!e.exige_po_pc,
          aguarda_faturamento_excel: !!e.aguarda_faturamento_excel,
          periodo_especifico_cobranca: !!e.periodo_especifico_cobranca,
          periodo_cobranca_inicio: e.periodo_cobranca_inicio ?? null,
          prioridade_maxima: !!e.prioridade_maxima_id,
          nao_reajustado: !!e.nao_reajustado,
          responsavel_contrato:
            (e.responsavel_user_id && nomesUsuarios[e.responsavel_user_id]) || e.responsavel_contrato || null,
        };
      });

      return map;
    },
    enabled: empresaIds.length > 0,
  });

  // Movimentações operacionais do mês para detectar "envio operacional feito"
  // e também para contar anexos do Cadastro (anexos_movimentacao) no badge "Anexos".
  // As consultas são feitas em lotes: listas grandes de IDs estouravam o tamanho
  // máximo da URL e a contagem voltava vazia (badge sempre 0).
  const grupoIdPorEmpresa = useMemo(() => {
    const m = new Map<string, string | null>();
    empresaIds.forEach((id) => m.set(id, empresaGrupoMap?.get(id)?.grupo_id ?? null));
    return m;
  }, [empresaIds, empresaGrupoMap]);

  const { data: operacionaisData = { envioMap: {}, anexosCountMap: {} } } = useQuery({
    queryKey: [
      "financeiro-operacionais-v3",
      mes,
      empresaIds.sort().join(","),
      Array.from(grupoIdPorEmpresa.values()).join(","),
      Object.keys(empresasMap).length,
    ],
    queryFn: async () => {
      if (empresaIds.length === 0) return { envioMap: {}, anexosCountMap: {} };

      const lotes = <T,>(arr: T[], size = 100) => {
        const out: T[][] = [];
        for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
        return out;
      };

      const movs: any[] = [];
      for (const ids of lotes(empresaIds)) {
        const { data, error } = await supabase
          .from("movimentacoes")
          .select("id, empresa_id, periodo, data_envio_financeiro")
          .eq("mes_referencia", mes)
          .in("empresa_id", ids);
        if (error) throw error;
        movs.push(...(data || []));
      }

      const envioMap: Record<string, boolean> = {};
      const movMetaById: Record<string, { empresa_id: string; periodo: string }> = {};
      const movIdsOp: string[] = [];
      movs.forEach((m: any) => {
        const key = `${m.empresa_id}|${m.periodo}`;
        if (m.data_envio_financeiro) envioMap[key] = true;
        movMetaById[m.id] = { empresa_id: m.empresa_id, periodo: m.periodo };
        movIdsOp.push(m.id);
      });

      // Contratos por grupo (para distribuir os anexos do Cadastro)
      const membrosPorGrupo = new Map<string, ContratoAlvo[]>();
      empresaIds.forEach((empresaId) => {
        const grupoId = grupoIdPorEmpresa.get(empresaId);
        if (!grupoId) return;
        const info = (empresasMap as any)[empresaId];
        const lista = membrosPorGrupo.get(grupoId) ?? [];
        lista.push({
          empresaId,
          nome: info?.nome ?? null,
          codigo: info?.codigo ?? null,
          cnpj: info?.cnpj ?? null,
        });
        membrosPorGrupo.set(grupoId, lista);
      });

      const anexosCountMap: Record<string, number> = {};
      const soma = (empresaId: string, periodo: string) => {
        const k = `${empresaId}|${periodo}`;
        anexosCountMap[k] = (anexosCountMap[k] || 0) + 1;
        // Fallback por competência: o período da movimentação operacional nem
        // sempre é o mesmo da linha do Faturamento (ex.: administradoras).
        const kAll = `${empresaId}|*`;
        anexosCountMap[kAll] = (anexosCountMap[kAll] || 0) + 1;
      };

      for (const ids of lotes(movIdsOp)) {
        const { data: anx, error: anxErr } = await supabase
          .from("anexos_movimentacao")
          .select("movimentacao_id, nome_arquivo")
          .in("movimentacao_id", ids);
        if (anxErr) throw anxErr;
        (anx || []).forEach((a: any) => {
          const meta = movMetaById[a.movimentacao_id];
          if (!meta) return;
          const grupoId = grupoIdPorEmpresa.get(meta.empresa_id) ?? null;
          const membros = grupoId ? membrosPorGrupo.get(grupoId) ?? [] : [];
          if (!grupoId || membros.length <= 1) {
            soma(meta.empresa_id, meta.periodo);
            return;
          }
          // A IA de leitura do nome define a qual contrato do grupo o anexo
          // pertence. Sem identificação, o anexo permanece compartilhado.
          const match = identificarContratoDoAnexo(a.nome_arquivo ?? "", membros);
          if (match) {
            soma(match.empresaId, meta.periodo);
          } else {
            membros.forEach((m) => soma(m.empresaId, meta.periodo));
          }
        });
      }

      return { envioMap, anexosCountMap };
    },
    enabled: empresaIds.length > 0,
  });

  const operacionaisMap = operacionaisData?.envioMap ?? {};
  const anexosCadastroCountMap = operacionaisData?.anexosCountMap ?? {};


  // Anexos de implantação (rótulo "Contrato") — contados por empresa.
  // Só contam na PRIMEIRA competência da empresa (mesma regra do visualizador).
  const { data: anexosImplantacaoCountMap = {} } = useQuery({
    queryKey: ["financeiro-anexos-implantacao", mes, empresaIds.sort().join(",")],
    queryFn: async () => {
      if (empresaIds.length === 0) return {} as Record<string, number>;
      const { data: emps } = await supabase
        .from("empresas")
        .select("id, primeira_competencia_financeira")
        .in("id", empresaIds);
      const primeiraMap = new Map<string, string | null>(
        ((emps as any[]) ?? []).map((e) => [e.id, e.primeira_competencia_financeira]),
      );
      // Também são elegíveis empresas que possuem lançamento de
      // "primeira mensalidade" nesta competência (mesmo que a primeira
      // competência cadastrada esteja divergente).
      const { data: primeirasMov } = await supabase
        .from("financeiro_movimentacoes")
        .select("empresa_id")
        .in("empresa_id", empresaIds)
        .eq("mes_referencia", mes)
        .eq("tipo_lancamento", "primeira_mensalidade");
      const comPrimeiraMensalidade = new Set(
        ((primeirasMov as any[]) ?? []).map((m) => m.empresa_id),
      );
      const elegiveis = empresaIds.filter(
        (id) => (primeiraMap.get(id) ?? null) === mes || comPrimeiraMensalidade.has(id),
      );
      if (elegiveis.length === 0) return {} as Record<string, number>;

      const { data, error } = await supabase
        .from("implantacao_anexos" as any)
        .select("empresa_id")
        .in("empresa_id", elegiveis);
      if (error) throw error;
      const map: Record<string, number> = {};
      (data || []).forEach((a: any) => {
        if (a.empresa_id) map[a.empresa_id] = (map[a.empresa_id] || 0) + 1;
      });
      return map;
    },
    enabled: empresaIds.length > 0,
  });

  // Pagadores cadastrados (financeiro_pagadores) por empresa
  const { data: pagadoresCadastradosMap = {} } = useQuery({
    queryKey: ["financeiro-pagadores-all", empresaIds.sort().join(",")],
    queryFn: async () => {
      if (empresaIds.length === 0) return {};
      const { data, error } = await supabase
        .from("financeiro_pagadores")
        .select("id, empresa_id, nome_pagador, cnpj, ativo, inativo_a_partir_de")
        .in("empresa_id", empresaIds);
      if (error) throw error;
      const map: Record<string, Array<{ id: string; empresa_id: string; nome_pagador: string; cnpj: string | null; ativo: boolean; inativo_a_partir_de?: string | null }>> = {};
      (data || []).forEach((p: any) => {
        if (!map[p.empresa_id]) map[p.empresa_id] = [];
        map[p.empresa_id].push(p);
      });
      return map;
    },
    enabled: empresaIds.length > 0,
  });

  // Anexos por movimentação (com tipo para calcular status: PDF > XLS)
  const movIds = useMemo(() => financeiroRaw.map((f) => f.id), [financeiroRaw]);
  const grupoSignature = useMemo(
    () =>
      empresaIds
        .map((empresaId) => `${empresaId}:${empresaGrupoMap?.get(empresaId)?.grupo_id ?? ""}`)
        .sort()
        .join("|"),
    [empresaIds, empresaGrupoMap],
  );

  const { data: anexosMap = {} } = useQuery({
    queryKey: ["financeiro-anexos-list", movIds.sort().join(","), grupoSignature],
    queryFn: async () => {
      if (movIds.length === 0) return {};
      const { data, error } = await supabase
        .from("anexos_financeiro")
        .select("id, relatorio_fonte_id, financeiro_movimentacao_id, mime_type, nome_arquivo, storage_path, uploaded_by, created_at, origem, grupo_id, compartilhado_grupo, contrato_origem_id")
        .in("financeiro_movimentacao_id", movIds)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const map: Record<
        string,
        Array<{
          mime_type: string | null;
          nome_arquivo: string | null;
          storage_path: string | null;
          uploaded_by: string | null;
          created_at: string;
          origem: string | null;
          grupo_id?: string | null;
          compartilhado_grupo?: boolean | null;
          contrato_origem_id?: string | null;
          _compartilhado_grupo?: boolean;
        }>
      > = {};
      const pushAnexo = (movId: string, a: any, compartilhado = false) => {
        if (!map[movId]) map[movId] = [];
        const pathKey = a.storage_path || `${a.financeiro_movimentacao_id}:${a.nome_arquivo}`;
        if (map[movId].some((item) => (item.storage_path || `${a.financeiro_movimentacao_id}:${item.nome_arquivo}`) === pathKey)) return;
        map[movId].push({
          mime_type: a.mime_type ?? null,
          nome_arquivo: a.nome_arquivo ?? null,
          storage_path: a.storage_path ?? null,
          uploaded_by: a.uploaded_by ?? null,
          created_at: a.created_at,
          origem: a.origem ?? null,
          grupo_id: a.grupo_id ?? null,
          compartilhado_grupo: a.compartilhado_grupo ?? null,
          contrato_origem_id: a.contrato_origem_id ?? null,
          ...(compartilhado ? { _compartilhado_grupo: true, _origem_mov_id: a.financeiro_movimentacao_id } : {}),
        });
      };

      data.forEach((a: any) => {
        pushAnexo(a.financeiro_movimentacao_id, a);
      });

      if (empresaGrupoMap?.size) {
        const movMeta = new Map(
          financeiroRaw.map((f) => [
            f.id,
            { empresa_id: f.empresa_id, mes_referencia: f.mes_referencia, periodo: f.periodo },
          ]),
        );
        const anexosPorGrupoPeriodo = new Map<string, any[]>();

        data.forEach((a: any) => {
          if (!anexoCompartilhavelNoGrupo(a)) return;
          const meta = movMeta.get(a.financeiro_movimentacao_id);
          const grupoId = meta ? empresaGrupoMap.get(meta.empresa_id)?.grupo_id : null;
          if (!meta || !grupoId) return;
          const key = `${grupoId}|${meta.mes_referencia}|${meta.periodo}`;
          const list = anexosPorGrupoPeriodo.get(key) ?? [];
          list.push(a);
          anexosPorGrupoPeriodo.set(key, list);
        });

        financeiroRaw.forEach((f) => {
          const grupoId = empresaGrupoMap.get(f.empresa_id)?.grupo_id;
          if (!grupoId) return;
          const compartilhados = anexosPorGrupoPeriodo.get(`${grupoId}|${f.mes_referencia}|${f.periodo}`) ?? [];
          compartilhados.forEach((a) => {
            if (a.financeiro_movimentacao_id === f.id) return;
            pushAnexo(f.id, a, true);
          });
        });
      }

      return map;
    },
    enabled: movIds.length > 0,
  });

  // Helper para comparar CNPJ ignorando máscara.
  // Normaliza para 14 dígitos com zero-padding à esquerda (alguns CNPJs ficam
  // sem o "0" inicial quando são tratados como número em planilhas/parsers).
  const onlyDigits = (s?: string | null) => {
    const d = (s || "").replace(/\D/g, "");
    if (d.length >= 11 && d.length < 14) return d.padStart(14, "0");
    return d;
  };

  // CNPJs detectados em cada arquivo analisado (chave: `${origem_mov_id}|${nome_arquivo}`)
  // Origem = contrato onde o anexo foi originalmente enviado.
  const { data: cnpjsPorAnexoOrigem } = useQuery({
    queryKey: ["financeiro-analises-cnpjs", mes, movIds.sort().join(",")],
    queryFn: async () => {
      const map = new Map<string, Set<string>>();
      if (movIds.length === 0) return map;
      const { data, error } = await supabase
        .from("financeiro_analises")
        .select("financeiro_movimentacao_id, nome_arquivo_excel, nome_arquivo_pdf, pagador_cnpj")
        .in("financeiro_movimentacao_id", movIds);
      if (error) throw error;
      (data || []).forEach((r: any) => {
        const cnpj = onlyDigits(r.pagador_cnpj);
        if (!cnpj || !r.financeiro_movimentacao_id) return;
        [r.nome_arquivo_excel, r.nome_arquivo_pdf].forEach((nm: string | null) => {
          if (!nm) return;
          const key = `${r.financeiro_movimentacao_id}|${nm}`;
          if (!map.has(key)) map.set(key, new Set());
          map.get(key)!.add(cnpj);
        });
      });
      return map;
    },
    enabled: movIds.length > 0,
  });

  // CNPJs reconhecidos para cada contrato (próprio + pagadores cadastrados ativos)
  const cnpjsPorContrato = useMemo(() => {
    const m = new Map<string, Set<string>>();
    financeiroRaw.forEach((f) => {
      const set = new Set<string>();
      const own = onlyDigits((empresasMap as any)[f.empresa_id]?.cnpj);
      if (own) set.add(own);
      ((pagadoresCadastradosMap as any)[f.empresa_id] || []).forEach((p: any) => {
        const n = onlyDigits(p.cnpj);
        if (p.ativo !== false && n) set.add(n);
      });
      m.set(f.id, set);
    });
    return m;
  }, [financeiroRaw, empresasMap, pagadoresCadastradosMap]);

  // Todos os CNPJs reconhecidos por algum contrato da competência.
  // Usado para só descartar um anexo próprio quando o CNPJ detectado nele
  // pertence de fato a OUTRO contrato (ex.: planilha da Tec Toy anexada no
  // Callidus). Se o CNPJ não é de nenhum outro contrato — caso comum de
  // planilha emitida em nome de outra razão social do mesmo cliente —
  // o anexo continua sendo analisado.
  const cnpjsReconhecidos = useMemo(() => {
    const s = new Set<string>();
    cnpjsPorContrato.forEach((set) => set.forEach((c) => s.add(c)));
    return s;
  }, [cnpjsPorContrato]);



  // Mapa: para cada movimentação, o user_id de quem anexou o PDF mais recente
  const pdfUploaderByMov = useMemo(() => {
    const map: Record<string, string> = {};
    Object.entries(anexosMap).forEach(([movId, list]) => {
      // já vem ordenado por created_at desc
      const pdf = (list as any[]).find(
        (a) =>
          a.uploaded_by &&
          anexoAlteraStatus(a) &&
          ((a.mime_type || "").toLowerCase().includes("pdf") ||
            (a.nome_arquivo || "").toLowerCase().endsWith(".pdf")),
      );

      if (pdf) map[movId] = pdf.uploaded_by;
    });
    return map;
  }, [anexosMap]);

  const uploaderIds = useMemo(
    () => Array.from(new Set(Object.values(pdfUploaderByMov))),
    [pdfUploaderByMov],
  );

  const { data: uploaderMap = {} } = useQuery({
    queryKey: ["financeiro-pdf-uploaders", uploaderIds.sort().join(",")],
    queryFn: async () => {
      if (uploaderIds.length === 0) return {};
      const { data, error } = await supabase
        .from("profiles")
        .select("user_id, display_name")
        .in("user_id", uploaderIds);
      if (error) throw error;
      const map: Record<string, string> = {};
      data.forEach((p: any) => {
        map[p.user_id] = p.display_name || "—";
      });
      return map;
    },
    enabled: uploaderIds.length > 0,
  });

  // Classificação do tipo de anexo (Excel / PDF NFS-e / Boleto / Comprovante / Outros)
  const classifyAnexoTipo = (nome: string | null, mime: string | null): string => {
    const n = (nome || "").toLowerCase();
    const m = (mime || "").toLowerCase();
    if (/\.(xlsx|xlsm|xls|csv)$/.test(n) || m.includes("spreadsheet") || m.includes("excel") || m === "text/csv") {
      return "Excel do faturamento";
    }
    if (/boleto/.test(n)) return "Boleto";
    if (n.endsWith(".pdf") || m === "application/pdf") return "PDF da NFS-e";
    if (m.startsWith("image/") || /\.(png|jpe?g|webp|gif)$/.test(n)) return "Comprovante";
    return "Outros";
  };

  // IDs de TODOS os uploaders presentes nos anexos (para nomes nos filtros/export/auditoria)
  const allUploaderIds = useMemo(() => {
    const s = new Set<string>();
    Object.values(anexosMap).forEach((list: any) => {
      (list as any[]).forEach((a) => { if (a.uploaded_by) s.add(a.uploaded_by); });
    });
    return Array.from(s);
  }, [anexosMap]);

  const { data: allUploaderMap = {} } = useQuery({
    queryKey: ["financeiro-anexos-uploaders", allUploaderIds.sort().join(",")],
    queryFn: async () => {
      if (allUploaderIds.length === 0) return {};
      const { data, error } = await supabase
        .from("profiles")
        .select("user_id, display_name")
        .in("user_id", allUploaderIds);
      if (error) throw error;
      const map: Record<string, string> = {};
      data.forEach((p: any) => { map[p.user_id] = p.display_name || "—"; });
      return map;
    },
    enabled: allUploaderIds.length > 0,
  });

  const anexadoPorOptions = useMemo(() => {
    return allUploaderIds
      .map((id) => ({ id, nome: allUploaderMap[id] || "—" }))
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  }, [allUploaderIds, allUploaderMap]);

  const TIPOS_ANEXO = ["Excel do faturamento", "PDF da NFS-e"];

  // Conjunto de movIds que casam com os filtros de anexo (Anexado por / Tipo)
  const movIdsMatchAnexoFilters = useMemo(() => {
    if (!filtroAnexadoPor && !filtroTipoAnexo) return null;
    const set = new Set<string>();
    Object.entries(anexosMap).forEach(([movId, list]) => {
      const match = (list as any[]).some((a) => {
        if (filtroAnexadoPor && a.uploaded_by !== filtroAnexadoPor) return false;
        if (filtroTipoAnexo && classifyAnexoTipo(a.nome_arquivo, a.mime_type) !== filtroTipoAnexo) return false;
        return true;
      });
      if (match) set.add(movId);
    });
    return set;
  }, [anexosMap, filtroAnexadoPor, filtroTipoAnexo]);



  // Cobranças abertas do mês
  const { data: cobrancasAbertas = [] } = useQuery({
    queryKey: ["cobrancas-abertas", mes, movIds.sort().join(",")],
    queryFn: async () => {
      if (movIds.length === 0) return [];
      const { data, error } = await supabase
        .from("cobrancas")
        .select("id, financeiro_movimentacao_id")
        .eq("status", "aberta")
        .in("financeiro_movimentacao_id", movIds);
      if (error) throw error;
      return data;
    },
    enabled: movIds.length > 0,
  });

  // Toast 1x por sessão se houver cobranças abertas
  useEffect(() => {
    if (cobrancasAbertas.length === 0) return;
    const key = `cob-toast-${mes}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    toast.warning(`${cobrancasAbertas.length} cobrança(s) aberta(s) neste mês`);
  }, [cobrancasAbertas.length, mes]);

  const { data: suspensosEncaminhados = new Set<string>() } = useQuery({
    queryKey: ["suspensos-encaminhados-financeiro"],
    queryFn: async () => {
      const { data, error } = await supabase.from("movimentacao_suspensos_encaminhamentos" as any).select("empresa_id, mes_referencia").eq("status", "encaminhado");
      if (error) throw error;
      return new Set(((data ?? []) as any[]).map((r) => `${r.empresa_id}|${r.mes_referencia}`));
    },
    enabled: !!user,
  });

  // Linhas enriquecidas
  const allRows: FinanceiroRow[] = useMemo(() => {
    // Empresas/competências com linha de "Primeira mensalidade": os anexos de
    // implantação (Contrato) contam apenas nessa linha.
    const empresasComPrimeiraMensalidade = new Set(
      financeiroRaw
        .filter((f: any) => f.tipo_lancamento === "primeira_mensalidade")
        .map((f: any) => `${f.empresa_id}|${f.mes_referencia}`),
    );
    return financeiroRaw
      .filter((f) => {
        const emp = empresasMap[f.empresa_id];
        if (emp?.nao_faturado_financeiro) return false;
        // Contrato suspenso encaminhado pela aba Movimentações segue para o Financeiro
        if (emp && !emp.ativa && suspensosEncaminhados.has(`${f.empresa_id}|${f.mes_referencia}`)) return true;
        // Oculta empresas desativadas (rescindidas/suspensas/inativas) pelo cadastro
        return emp ? emp.ativa : true;
      })


      .map((f) => {
      const emp = empresasMap[f.empresa_id];
      const envioOperacional = !!operacionaisMap[`${f.empresa_id}|${f.periodo}`];
      // "Período / Corte" sempre usa o subperíodo padrão da movimentação.
      const sub = f.periodo || "—";
      const periodoCorte = emp
        ? emp.tipo_movimentacao === "Diária"
          ? `Diária — ${sub}`
          : emp.tipo_movimentacao === "Fechada"
            ? `Fechada — ${sub}`
            : `— ${sub}`
        : `— ${sub}`;
      const uploaderId = pdfUploaderByMov[f.id];
      const anexosAll = anexosMap[f.id] || [];
      const cnpjsDoContrato = cnpjsPorContrato.get(f.id) ?? new Set<string>();
      // Tokens do nome da empresa para fallback de match por nome de arquivo
      // (usado quando o anexo compartilhado ainda não passou pela análise de CNPJ).
      const nomeTokens = (emp?.nome || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .split(/[^a-z0-9]+/)
        .filter((t) => t.length >= 3 && !["ltda", "indu", "industria", "comercio", "brasil", "eireli", "servicos", "do", "da", "de"].includes(t));
      const matchPorNomeArquivo = (nomeArquivo: string | null | undefined) => {
        if (!nomeArquivo) return false;
        const nm = nomeArquivo.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        // CNPJ próprio ou de pagador dentro do nome
        for (const c of cnpjsDoContrato) if (c && nm.replace(/\D/g, "").includes(c)) return true;
        // Token significativo do nome da empresa
        return nomeTokens.some((t) => nm.includes(t));
      };
      // Anexos vindos de Reajuste/Cobrança Retroativa não alteram o status.
      // Anexos compartilhados pelo grupo só contam para o status DESTE contrato
      // se alguma análise (na origem física do anexo OU neste contrato) identificou
      // um CNPJ que pertence a este contrato. Isso cobre o caso em que o PDF/Excel
      // foi anexado na TECWAY, mas analisado corretamente pela linha da TW.
      const anexosParaStatus = anexosAll.filter((a: any) => {
        if (!anexoAlteraStatus(a)) return false;
        const cnpjsDoArquivo = new Set<string>();
        const addCnpjsDetectados = (movId?: string | null) => {
          if (!movId || !a.nome_arquivo) return;
          cnpjsPorAnexoOrigem?.get(`${movId}|${a.nome_arquivo}`)?.forEach((c) => cnpjsDoArquivo.add(c));
        };
        addCnpjsDetectados(a._compartilhado_grupo ? a._origem_mov_id : f.id);
        if (a._compartilhado_grupo) addCnpjsDetectados(f.id);
        if (a._compartilhado_grupo) {
          // compartilhado: conta se o CNPJ detectado pertence a este contrato
          if (cnpjsDoArquivo.size > 0) {
            for (const c of cnpjsDoArquivo) if (cnpjsDoContrato.has(c)) return true;
            return false;
          }
          // Arquivo marcado explicitamente como compartilhado do grupo
          // (ex.: "GRUPO LENOVO - SETEMBRO2026.xlsx") vale para todos os
          // contratos do grupo, mesmo antes de ser analisado.
          if (a.compartilhado_grupo === true) return true;
          // Fallback: arquivo ainda não analisado — match por nome do arquivo
          // (CNPJ ou token significativo do nome da empresa).
          return matchPorNomeArquivo(a.nome_arquivo);
        }

        // próprio: só ignora se o CNPJ detectado pertence a OUTRO contrato
        if (cnpjsDoArquivo && cnpjsDoArquivo.size > 0) {
          for (const c of cnpjsDoArquivo) if (cnpjsDoContrato.has(c)) return true;
          for (const c of cnpjsDoArquivo) if (cnpjsReconhecidos.has(c)) return false;
          return true;
        }
        return true;
      });

      const temRetroativo =
        anexosAll.some((a: any) => a.origem === "retroativo") ||
        retroativasInfo.porMov.has(f.id) ||
        retroativasInfo.porEmpresa.has(f.empresa_id) ||
        arquivosReajusteInfo.porMov.has(f.id) ||
        arquivosReajusteInfo.porEmpresa.has(f.empresa_id);
      // Regra da primeira linha: anexos de implantação (contrato) equivalem ao
      // envio do Cadastro → a linha "Primeira mensalidade" fica "Aguardando Emissão".
      const temAnexoImplantacao =
        (f as any).tipo_lancamento === "primeira_mensalidade" &&
        ((anexosImplantacaoCountMap as Record<string, number>)[f.empresa_id] || 0) > 0;
      return {
        ...f,
        empresa_nome: emp?.nome || "—",
        // Responsável: sempre o responsável atual da empresa (igual à aba Empresas);
        // o valor gravado na linha só é usado quando a empresa não tem responsável.
        responsavel: emp?.responsavel_contrato || (f as any).responsavel || null,
        empresa_codigo: emp?.codigo ?? null,
        empresa_cnpj: emp?.cnpj ?? null,
        empresa_vidas: emp?.vidas ?? 0,
        periodo_corte: periodoCorte,
        status: calcularStatusFinanceiro(
          f,
          envioOperacional || temAnexoImplantacao,
          anexosParaStatus,
          !!emp?.exige_po_pc,
          !!emp?.aguarda_faturamento_excel,
        ),
        anexos_count:
          anexosAll.length +
          (anexosCadastroCountMap[`${f.empresa_id}|${f.periodo}`] ||
            anexosCadastroCountMap[`${f.empresa_id}|*`] ||
            0) +
          (((f as any).tipo_lancamento === "primeira_mensalidade" ||
          !empresasComPrimeiraMensalidade.has(`${f.empresa_id}|${f.mes_referencia}`)
            ? (anexosImplantacaoCountMap as Record<string, number>)[f.empresa_id] || 0
            : 0)),
        enviado_por_nome: uploaderId ? uploaderMap[uploaderId] || null : null,
        faturamento_iniciado_por: (f as any).faturamento_iniciado_por ?? null,
        faturamento_iniciado_por_nome: (f as any).faturamento_iniciado_por_nome ?? null,
        faturamento_iniciado_em: (f as any).faturamento_iniciado_em ?? null,
        retroativo: temRetroativo,
        aporte: aportesPorEmpresa[f.empresa_id] ?? null,
        pagamento_via_deposito: !!emp?.pagamento_via_deposito,
        prioridade_maxima: !!emp?.prioridade_maxima,
        nao_reajustado: !!emp?.nao_reajustado,
        prioridade_intensa: !!emp?.prioridade_maxima && isPrioridadeAlertaIntenso({
          tipo_movimentacao: emp?.tipo_movimentacao,
          periodo_movimentacao: emp?.periodo_movimentacao,
          data_corte: emp?.data_corte,
          status_empresa: emp?.ativa ? "Ativa" : "Inativa",
        }),
      };
    });

  }, [financeiroRaw, empresasMap, operacionaisMap, anexosCadastroCountMap, anexosImplantacaoCountMap, anexosMap, pdfUploaderByMov, uploaderMap, cnpjsPorContrato, cnpjsPorAnexoOrigem, retroativasInfo, arquivosReajusteInfo, aportesPorEmpresa, suspensosEncaminhados]);

  // Tipos únicos para o filtro
  const tiposUnicos = useMemo(() => {
    const s = new Set<string>();
    allRows.forEach((r) => {
      if (r.tipo_cobranca?.trim()) s.add(r.tipo_cobranca.trim());
    });
    return Array.from(s).sort();
  }, [allRows]);

  const emissaoOptions = useMemo(
    () => montarOpcoesFiltroEmissao(allRows.map((r) => r.dia_emissao)),
    [allRows],
  );

  // Empresas que o usuário está acompanhando (faturando) — persiste até o usuário fechar via X
  const [acompanhandoIds, setAcompanhandoIds] = useSessionState<string[]>(
    "financeiro:acompanhandoIds",
    [],
  );
  const [filtroAcompanhamento, setFiltroAcompanhamento] = useSessionState<string | null>(
    "financeiro:filtroAcompanhamento",
    null,
  );
  // Empresas dispensadas pelo usuário (fechou via X) — não devem voltar automaticamente
  const [dispensadosIds, setDispensadosIds] = useSessionState<string[]>(
    "financeiro:dispensadosIds",
    [],
  );

  // Chave composta empresa+mês para escopo dos chips por competência.
  const chaveAcomp = (empresaId: string, mesRef: string) => `${empresaId}|${mesRef}`;

  // Chips fechados pelo usuário persistidos no banco — sobrevive a F5 / troca de aba.
  const { data: chipsOcultos = [] } = useQuery({
    queryKey: ["financeiro-chips-ocultos", user?.id, mes],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("financeiro_chips_ocultos" as any)
        .select("empresa_id")
        .eq("user_id", user!.id)
        .eq("competencia", mes);
      if (error) throw error;
      return ((data ?? []) as unknown) as Array<{ empresa_id: string }>;
    },
  });
  const ocultosSet = useMemo(
    () => new Set(chipsOcultos.map((c) => c.empresa_id)),
    [chipsOcultos],
  );

  // Auto-adiciona ao acompanhamento quando o próprio usuário inicia um faturamento.
  // O acompanhamento é escopo POR COMPETÊNCIA: iniciar faturamento em Mai não
  // reflete em Jun. Cada par empresa+mes_referencia é tratado separadamente.
  useEffect(() => {
    if (!user?.id) return;
    const dispensados = new Set(dispensadosIds);
    const novos: string[] = [];
    const limparDispensa: string[] = [];
    allRows.forEach((r) => {
      if (r.faturamento_iniciado_por !== user.id) return;
      // Enquanto o faturamento foi iniciado por este usuário e a nota ainda
      // não foi enviada ao cliente, o chip de acompanhamento deve existir —
      // independente do status derivado (Faturado, Nota emitida, Aguardando
      // validação). Antes filtrávamos só "Em faturamento"/"Faturado", o que
      // fazia o chip sumir após anexar o PDF (status vira "Nota emitida").
      const ativo = !!r.faturamento_iniciado_em && r.status !== "Enviada";
      if (!ativo) return;
      const rowMes = r.mes_referencia || mes;
      // Se o chip está oculto persistido nesta competência, NÃO reativa.
      if (rowMes === mes && ocultosSet.has(r.empresa_id)) return;
      const key = chaveAcomp(r.empresa_id, rowMes);
      if (dispensados.has(key)) {
        limparDispensa.push(key);
      }
      novos.push(key);
    });
    if (limparDispensa.length > 0) {
      setDispensadosIds((prev) => prev.filter((k) => !limparDispensa.includes(k)));
    }
    if (novos.length === 0) return;
    setAcompanhandoIds((prev) => {
      const set = new Set(prev);
      let changed = false;
      novos.forEach((k) => {
        if (!set.has(k)) {
          set.add(k);
          changed = true;
        }
      });
      return changed ? Array.from(set) : prev;
    });
  }, [allRows, user?.id, mes, setAcompanhandoIds, dispensadosIds, setDispensadosIds, ocultosSet]);

  // Chips: uma linha "mãe" por empresa acompanhada NESTA competência.
  const faturandoRows = useMemo(() => {
    if (acompanhandoIds.length === 0) return [] as FinanceiroRow[];
    // Filtra apenas chaves do mês atualmente visualizado.
    const idsDoMes = new Set(
      acompanhandoIds
        .filter((k) => k.endsWith(`|${mes}`))
        .map((k) => k.split("|")[0]),
    );
    if (idsDoMes.size === 0) return [];
    const dispensados = new Set(dispensadosIds);
    const byEmpresa = new Map<string, FinanceiroRow>();
    // Prioriza a linha que realmente está em faturamento (evita que uma
    // movimentação duplicada/pendente da mesma empresa "esconda" o chip).
    const peso = (r: FinanceiroRow) =>
      (r.faturamento_iniciado_em ? 2 : 0) + (r.status !== "Pendente" ? 1 : 0);
    allRows.forEach((r) => {
      if (!idsDoMes.has(r.empresa_id)) return;
      if ((r.mes_referencia || mes) !== mes) return;
      const prev = byEmpresa.get(r.empresa_id);
      if (
        !prev ||
        peso(r) > peso(prev) ||
        (peso(r) === peso(prev) && (r.created_at || "") > (prev.created_at || ""))
      ) {
        byEmpresa.set(r.empresa_id, r);
      }
    });

    return Array.from(byEmpresa.values()).filter((r) => {
      // Persistido no banco: chip ocultado pelo usuário nesta competência.
      if (ocultosSet.has(r.empresa_id)) return false;
      if (r.status === "Enviada") return false;
      // O chip é pessoal: só aparece para quem iniciou o faturamento.
      // Evita que um chip antigo (persistido na sessão) continue exibido
      // quando o faturamento foi iniciado por outro usuário.
      if (
        r.faturamento_iniciado_por &&
        r.faturamento_iniciado_por !== user?.id
      ) {
        return false;
      }

      // Se o usuário cancelou o faturamento, o status volta para "Pendente"
      // / "Aguardando Emissão" / "Fora do prazo" (sem faturamento_iniciado_em
      // e sem anexos). Nesse caso, removemos o chip "Faturando"
      // automaticamente para não deixar o usuário preso.
      if (
        !r.faturamento_iniciado_em &&
        (r.status === "Pendente" ||
          r.status === "Aguardando nota" ||
          r.status === "Fora do prazo")
      ) {
        return false;
      }

      const finalizado =
        r.status === "Nota emitida" ||
        r.status === "Aguardando validação" ||
        r.status === "Aguardando faturamento";
      return !(finalizado && dispensados.has(chaveAcomp(r.empresa_id, mes)));
    });
  }, [allRows, acompanhandoIds, dispensadosIds, mes, ocultosSet, user?.id]);

  // ===== Agrupamento de chips de Faturados (drag & drop) =====
  // Persistido em public.financeiro_chip_grupos (compartilhado entre usuários)
  type ChipGrupo = { id: string; empresaIds: string[] };

  const { data: chipGruposDb = [] } = useQuery({
    queryKey: ["financeiro-chip-grupos", mes],
    enabled: !!user?.id && !!mes,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("financeiro_chip_grupos" as any)
        .select("id, empresa_ids")
        .eq("competencia", mes);
      if (error) throw error;
      return ((data as any[]) ?? []).map((r) => ({
        id: r.id as string,
        empresaIds: (r.empresa_ids as string[]) ?? [],
      })) as ChipGrupo[];
    },
  });

  const chipGrupos: ChipGrupo[] = chipGruposDb;
  const [grupoExpandidoId, setGrupoExpandidoId] = useState<string | null>(null);
  const [dragOverChipId, setDragOverChipId] = useState<string | null>(null);

  const invalidateGrupos = () =>
    queryClient.invalidateQueries({ queryKey: ["financeiro-chip-grupos", mes] });

  // NÃO fazemos auto-limpeza dos grupos persistidos.
  // Motivo: `faturandoRows` exclui empresas cujo status mudou (ex.: nota
  // foi enviada → "Enviada", ou faturamento cancelado → "Pendente"). Se
  // pruna o grupo com base nesse conjunto, basta um membro mudar de
  // status para o grupo ser apagado inteiro do banco — depois de F5 todos
  // os chips voltam soltos. O render abaixo já ignora visualmente grupos
  // com <2 membros visíveis, e o usuário tem o botão "Desfazer grupo"
  // para remover manualmente quando desejar.

  const grupoDeEmpresa = (empresaId: string) =>
    chipGrupos.find((g) => g.empresaIds.includes(empresaId));

  const adicionarAoGrupo = async (grupoId: string, empresaId: string) => {
    const alvo = chipGrupos.find((g) => g.id === grupoId);
    if (!alvo) return;
    const novoIds = Array.from(new Set([...alvo.empresaIds, empresaId]));
    // Remove de outros grupos
    const outros = chipGrupos.filter((g) => g.id !== grupoId && g.empresaIds.includes(empresaId));
    for (const o of outros) {
      const restante = o.empresaIds.filter((id) => id !== empresaId);
      if (restante.length < 2) {
        await supabase.from("financeiro_chip_grupos" as any).delete().eq("id", o.id);
      } else {
        await supabase
          .from("financeiro_chip_grupos" as any)
          .update({ empresa_ids: restante })
          .eq("id", o.id);
      }
    }
    await supabase
      .from("financeiro_chip_grupos" as any)
      .update({ empresa_ids: novoIds })
      .eq("id", grupoId);
    invalidateGrupos();
  };

  const criarGrupo = async (empresaIdA: string, empresaIdB: string) => {
    if (empresaIdA === empresaIdB) return;
    // Remove ambas de qualquer grupo existente
    for (const g of chipGrupos) {
      if (g.empresaIds.includes(empresaIdA) || g.empresaIds.includes(empresaIdB)) {
        const restante = g.empresaIds.filter((id) => id !== empresaIdA && id !== empresaIdB);
        if (restante.length < 2) {
          await supabase.from("financeiro_chip_grupos" as any).delete().eq("id", g.id);
        } else {
          await supabase
            .from("financeiro_chip_grupos" as any)
            .update({ empresa_ids: restante })
            .eq("id", g.id);
        }
      }
    }
    const { data, error } = await supabase
      .from("financeiro_chip_grupos" as any)
      .insert({
        competencia: mes,
        empresa_ids: [empresaIdA, empresaIdB],
        created_by: user?.id ?? null,
      })
      .select("id")
      .single();
    if (!error && data) setGrupoExpandidoId((data as any).id);
    invalidateGrupos();
  };

  const removerDoGrupo = async (empresaId: string) => {
    for (const g of chipGrupos) {
      if (!g.empresaIds.includes(empresaId)) continue;
      const restante = g.empresaIds.filter((id) => id !== empresaId);
      if (restante.length < 2) {
        await supabase.from("financeiro_chip_grupos" as any).delete().eq("id", g.id);
      } else {
        await supabase
          .from("financeiro_chip_grupos" as any)
          .update({ empresa_ids: restante })
          .eq("id", g.id);
      }
    }
    invalidateGrupos();
  };

  const desfazerGrupo = async (grupoId: string) => {
    await supabase.from("financeiro_chip_grupos" as any).delete().eq("id", grupoId);
    if (grupoExpandidoId === grupoId) setGrupoExpandidoId(null);
    invalidateGrupos();
  };


  // Se o chip ativo (filtroAcompanhamento) saiu da lista de faturandoRows
  // (ex.: usuário enviou a nota e status virou "Enviada"), limpa o filtro
  // automaticamente para não deixar o usuário "preso" numa tabela vazia.
  useEffect(() => {
    if (!filtroAcompanhamento) return;
    const aindaExiste = faturandoRows.some((r) => r.empresa_id === filtroAcompanhamento);
    if (!aindaExiste) setFiltroAcompanhamento(null);
  }, [filtroAcompanhamento, faturandoRows, setFiltroAcompanhamento]);

  const removerAcompanhamento = async (empresaId: string) => {
    const key = chaveAcomp(empresaId, mes);
    setAcompanhandoIds((prev) => prev.filter((k) => k !== key));
    setFiltroAcompanhamento((cur) => (cur === empresaId ? null : cur));
    // Marca como dispensado (por competência) para não reaparecer automaticamente
    setDispensadosIds((prev) => (prev.includes(key) ? prev : [...prev, key]));

    // Persiste no banco para sobreviver a F5 / troca de aba.
    if (user?.id) {
      const statusAtual =
        allRows.find(
          (r) => r.empresa_id === empresaId && (r.mes_referencia || mes) === mes,
        )?.status ?? null;
      const { error } = await supabase
        .from("financeiro_chips_ocultos" as any)
        .upsert(
          {
            user_id: user.id,
            empresa_id: empresaId,
            competencia: mes,
            status: statusAtual,
            ocultado_em: new Date().toISOString(),
          },
          { onConflict: "user_id,empresa_id,competencia" },
        );
      if (error) {
        toast.error("Não foi possível salvar a ocultação do chip");
      } else {
        queryClient.invalidateQueries({ queryKey: ["financeiro-chips-ocultos", user.id, mes] });
      }
    }
  };


  // KPI/Chart: aplica APENAS filtro de período
  const kpiRows = useMemo(() => {
    return filtroPeriodo ? allRows.filter((r) => r.periodo === filtroPeriodo) : allRows;
  }, [allRows, filtroPeriodo]);

  // PeriodSummary: contagem total (sem filtros)
  const countByPeriodo = useMemo(() => {
    const c: Record<string, number> = {};
    PERIODOS_FIN.forEach((p) => (c[p] = 0));
    allRows.forEach((r) => {
      c[r.periodo] = (c[r.periodo] || 0) + 1;
    });
    return c;
  }, [allRows]);

  // Tabela: aplica TODOS os filtros e expande 1 linha por pagador cadastrado
  const [orbitOpen, setOrbitOpen] = useState(false);

  const filteredRows = useMemo(() => {
    const q = busca.trim().toLowerCase();
    const base = allRows.filter((r) => {
      if (filtroPeriodo && r.periodo !== filtroPeriodo) return false;
      if (filtroStatus.length > 0 && !filtroStatus.includes(r.status)) return false;
      if (filtroTipo.length > 0 && !filtroTipo.includes(r.tipo_cobranca || "")) return false;
      if (!correspondeFiltroEmissao(r.dia_emissao, filtroEmissao)) return false;
      if (movIdsMatchAnexoFilters && !movIdsMatchAnexoFilters.has(r.id)) return false;
      if (somenteOverdue && (r.dentro_prazo || r.data_envio_nota)) return false;
      if (filtroGrupo) {
        const g = empresaGrupoMap?.get(r.empresa_id);
        if (!g || g.grupo_id !== filtroGrupo) return false;
      }
      if (filtroAcompanhamento) {
        const focusGrupo = empresaGrupoMap?.get(filtroAcompanhamento)?.grupo_id;
        if (focusGrupo) {
          const rowGrupo = empresaGrupoMap?.get(r.empresa_id)?.grupo_id;
          if (r.empresa_id !== filtroAcompanhamento && rowGrupo !== focusGrupo) return false;
        } else if (r.empresa_id !== filtroAcompanhamento) {
          return false;
        }
      }

      return true;
    }).map((r) => {
      const g = empresaGrupoMap?.get(r.empresa_id);
      return g ? ({ ...r, grupo_nome: g.nome_grupo, grupo_id: g.grupo_id } as any) : r;
    });

    // Cada linha = 1 pagador individual (1 CNPJ).
    // - Sem pagadores cadastrados: mostra a linha-mãe sozinha.
    // - Com pagadores cadastrados: mostra um por um. Se o CNPJ da empresa-mãe NÃO estiver
    //   entre os pagadores cadastrados, inclui também a linha-mãe (evita "sumir" o CNPJ do contrato).
    const onlyDigits = (s: string | null | undefined) => (s || "").replace(/\D/g, "");
    // Pagador encerrado (inativo_a_partir_de) some da competência informada em diante,
    // mas continua visível nas competências anteriores.
    const vigenteNaCompetencia = (p: any, competencia: string | null | undefined) =>
      !p.inativo_a_partir_de || !competencia || competencia < p.inativo_a_partir_de;
    const expanded: FinanceiroRow[] = [];
    base.forEach((r) => {
      const pagadores = (pagadoresCadastradosMap[r.empresa_id] || []).filter(
        (p) => p.ativo && vigenteNaCompetencia(p, (r as any).mes_referencia ?? mes),
      );

      if (pagadores.length === 0) {
        expanded.push({ ...r, rowKey: r.id, pagador_id: null });
        return;
      }

      const cnpjMae = onlyDigits(r.empresa_cnpj);
      const cnpjsPagadores = new Set(pagadores.map((p) => onlyDigits(p.cnpj)).filter(Boolean));
      const maeNaoCadastrada = !!cnpjMae && !cnpjsPagadores.has(cnpjMae);

      if (maeNaoCadastrada || pagadores.length === 0) {
        expanded.push({ ...r, rowKey: r.id, pagador_id: null });
      }

      pagadores.forEach((p) => {
        expanded.push({
          ...r,
          empresa_nome: p.nome_pagador,
          empresa_cnpj: p.cnpj ?? r.empresa_cnpj,
          rowKey: `${r.id}::${p.id}`,
          pagador_id: p.id,
        });
      });
    });



    // Filtro de busca aplicado SOBRE as linhas já expandidas (busca pelo pagador certo)
    if (!q) return expanded;
    return expanded.filter((r) => {
      const hay = `${r.empresa_nome} ${r.empresa_codigo || ""} ${r.empresa_cnpj || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [allRows, busca, mes, filtroStatus, filtroTipo, filtroEmissao, filtroPeriodo, somenteOverdue, pagadoresCadastradosMap, movIdsMatchAnexoFilters, filtroGrupo, empresaGrupoMap, filtroAcompanhamento]);

  // Ordenação aplicada após filtros
  const sortedRows = useMemo(() => {
    const arr = [...filteredRows];
    const cmpStr = (a: string | null | undefined, b: string | null | undefined) =>
      (a || "").localeCompare(b || "", "pt-BR", { sensitivity: "base" });
    const cmpDate = (a: string | null | undefined, b: string | null | undefined, dir: 1 | -1) => {
      const av = a ? new Date(a).getTime() : null;
      const bv = b ? new Date(b).getTime() : null;
      if (av === null && bv === null) return 0;
      if (av === null) return 1; // nulos sempre ao final
      if (bv === null) return -1;
      return (av - bv) * dir;
    };
    // Para ordenar por "Envio da nota" usamos data_envio_nota; quando não houver
    // (ex.: status Aguardando Emissão), fazemos fallback para aguardando_nota_em
    // (data em que o Cadastro enviou ao Financeiro), assim a ordenação sempre
    // produz um resultado visível e útil.
    const envioKey = (r: any) => r?.data_envio_nota ?? r?.aguardando_nota_em ?? null;
    switch (ordenacao) {
      case "envio_desc":
        arr.sort((a, b) => cmpDate(envioKey(a), envioKey(b), -1));
        break;
      case "envio_asc":
        arr.sort((a, b) => cmpDate(envioKey(a), envioKey(b), 1));
        break;
      case "cadastro_asc":
        // Mais antigo anexado pelo Cadastro (envio ao Financeiro)
        arr.sort((a, b) => cmpDate((a as any).aguardando_nota_em, (b as any).aguardando_nota_em, 1));
        break;
      case "cadastro_desc":
        // Mais recente anexado pelo Cadastro (envio ao Financeiro)
        arr.sort((a, b) => cmpDate((a as any).aguardando_nota_em, (b as any).aguardando_nota_em, -1));
        break;
      case "empresa_asc":
        arr.sort((a, b) => cmpStr(a.empresa_nome, b.empresa_nome));
        break;
      case "empresa_desc":
        arr.sort((a, b) => cmpStr(b.empresa_nome, a.empresa_nome));
        break;
      case "vidas_desc":
        arr.sort((a, b) => (b.empresa_vidas || 0) - (a.empresa_vidas || 0));
        break;
      case "vidas_asc":
        arr.sort((a, b) => (a.empresa_vidas || 0) - (b.empresa_vidas || 0));
        break;
      case "status":
        arr.sort((a, b) => cmpStr(a.status, b.status) || cmpStr(a.empresa_nome, b.empresa_nome));
        break;
    }
    return arr;
  }, [filteredRows, ordenacao]);

  // KPIs
  const kpis = useMemo(() => {
    const onlyDigits = (s: string | null | undefined) => (s || "").replace(/\D/g, "");
    const vigenteNaCompetencia = (p: any, competencia: string | null | undefined) =>
      !p.inativo_a_partir_de || !competencia || competencia < p.inativo_a_partir_de;
    const empresasUnicas = new Map<string, string | null>();
    kpiRows.forEach((r) => {
      if (!empresasUnicas.has(r.empresa_id)) empresasUnicas.set(r.empresa_id, r.empresa_cnpj);
    });
    let totalPagadores = 0;
    empresasUnicas.forEach((cnpjMae, empId) => {
      const lista = (pagadoresCadastradosMap[empId] || []).filter(
        (p: any) => p.ativo && vigenteNaCompetencia(p, mes),
      );
      if (lista.length === 0) {
        totalPagadores += 1;
      } else {
        const cnpjsPag = new Set(lista.map((p: any) => onlyDigits(p.cnpj)).filter(Boolean));
        const incluiMae = !!onlyDigits(cnpjMae) && !cnpjsPag.has(onlyDigits(cnpjMae));
        totalPagadores += lista.length + (incluiMae ? 1 : 0);
      }
    });


    // Contratos = código de contrato distintos. Empresas sem código contam individualmente.
    const contratosSet = new Set(
      kpiRows.map((r) => r.empresa_codigo?.trim() || `__sem__${r.empresa_id}`),
    );
    // Todos os indicadores de status contam PAGADORES (mesma expansão do Total pagadores):
    // sem pagadores cadastrados → 1; com pagadores → nº de pagadores + CNPJ mãe (se não repetido).
    // Cada empresa conta uma única vez por status, mesmo com várias linhas.
    const contar = (statuses: StatusFinanceiro[]) =>
      contarPagadoresPorStatus(kpiRows, pagadoresCadastradosMap, mes, statuses);
    return {
      totalEmpresas: contratosSet.size,
      totalPagadores,
      notasEnviadas: contar(["Enviada"]),
      notaEmitida: contar(["Nota emitida"]),
      aguardandoNota: contar(["Aguardando nota"]),
      aguardandoValidacao: contar(["Aguardando validação"]),
      aguardandoFaturamento: contar(["Aguardando faturamento"]),
      pendentes: contar(["Pendente"]),
      emFaturamento: contar(["Em faturamento"]),
      faturado: contar(["Faturado"]),
    };
  }, [kpiRows, pagadoresCadastradosMap, mes]);

  // Provisionar movimentações financeiras do mês:
  // - Todas as empresas ATIVAS com período válido
  // - + Empresas INATIVAS que tenham movimentação operacional registrada no mês
  //   (para alinhar a contagem com a aba Dashboard / "Resumo Geral por Período")
  const provisionarMutation = useMutation({
    mutationFn: async () => {
      const { data: empresas, error: empErr } = await supabase
        .from("empresas")
        .select("id, nome, tipo_movimentacao, periodo_movimentacao, data_corte, status_empresa, responsavel_contrato, nao_faturado_financeiro, data_implantacao, vencimento_competencia")
        .eq("nao_faturado_financeiro", false);
      if (empErr) throw empErr;

      const PERIODO_FIM_DIA: Record<string, number> = {
        "01-05": 5, "05-10": 10, "10-15": 15, "15-20": 20, "20-25": 25, "25-30": 30,
      };
      const vigenciaAlcancaPeriodo = (dataImpl: string | null | undefined, periodo: string) => {
        if (!dataImpl) return true;
        const [yi, mi, di] = dataImpl.split("-").map(Number);
        const [yr, mrn] = mes.split("-").map(Number);
        if (yi > yr || (yi === yr && mi > mrn)) return false;
        if (yi < yr || (yi === yr && mi < mrn)) return true;
        return di <= (PERIODO_FIM_DIA[periodo] ?? 31);
      };


      // Movimentações operacionais já existentes no mês (para incluir Inativas com histórico)
      const { data: movsMes, error: movErr } = await supabase
        .from("movimentacoes")
        .select("empresa_id, periodo")
        .eq("mes_referencia", mes);
      if (movErr) throw movErr;

      // Continuidade: períodos do mês financeiro anterior — mantém a empresa na
      // nova competência mesmo quando a configuração de período/data de corte
      // mudou entre as competências (evita "sumir" linhas já preenchidas antes).
      const [yrMes, mrMes] = mes.split("-").map(Number);
      const prevDate = new Date(yrMes, mrMes - 2, 1);
      const prevMes = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;
      const { data: finPrev, error: finPrevErr } = await supabase
        .from("financeiro_movimentacoes")
        .select("empresa_id, periodo, tipo_analise, dia_emissao, tipo_cobranca, possui_prorrogacao, data_vencimento")
        .eq("mes_referencia", prevMes);
      if (finPrevErr) throw finPrevErr;

      // Calcula data_vencimento para o novo mês mantendo o mesmo dia (com clamp para o último dia)
      // e respeitando a regra de competência do vencimento da empresa
      // (mês anterior / atual / posterior à competência do faturamento).
      const [yrNew, mrNew] = mes.split("-").map(Number);
      const regraVencimentoPorEmpresa = new Map<string, string>();
      (empresas || []).forEach((e: any) => {
        regraVencimentoPorEmpresa.set(e.id, e.vencimento_competencia ?? "atual");
      });
      const buildVencimentoNovo = (
        vencAnterior: string | null | undefined,
        empresaId: string,
      ): string | null => {
        if (!vencAnterior) return null;
        const dia = Number(vencAnterior.slice(8, 10));
        if (!dia) return null;
        const base = aplicarOffsetCompetencia(
          mrNew - 1,
          yrNew,
          regraVencimentoPorEmpresa.get(empresaId),
        );
        const ultimoDia = new Date(base.ano, base.mes0 + 1, 0).getDate();
        const diaFinal = Math.min(dia, ultimoDia);
        return `${base.ano}-${String(base.mes0 + 1).padStart(2, "0")}-${String(diaFinal).padStart(2, "0")}`;
      };

      // Configurações por contrato (empresa+periodo) replicadas da competência anterior
      const configPrev = new Map<string, { tipo_analise?: string | null; dia_emissao?: number | null; tipo_cobranca?: string | null; possui_prorrogacao?: boolean | null; data_vencimento?: string | null }>();
      (finPrev || []).forEach((m: any) => {
        configPrev.set(`${m.empresa_id}|${m.periodo}`, {
          tipo_analise: m.tipo_analise,
          dia_emissao: m.dia_emissao,
          tipo_cobranca: m.tipo_cobranca,
          possui_prorrogacao: m.possui_prorrogacao,
          data_vencimento: buildVencimentoNovo(m.data_vencimento, m.empresa_id),
        });
      });

      const operacionaisPorEmpresa = new Map<string, Set<string>>();
      const addPeriodo = (empresa_id: string, periodo: string) => {
        if (!operacionaisPorEmpresa.has(empresa_id)) {
          operacionaisPorEmpresa.set(empresa_id, new Set());
        }
        operacionaisPorEmpresa.get(empresa_id)!.add(periodo);
      };
      (movsMes || []).forEach((m) => addPeriodo(m.empresa_id, m.periodo));
      (finPrev || []).forEach((m) => addPeriodo(m.empresa_id, m.periodo));

      const PERIODOS_VALIDOS = new Set(PERIODOS_FIN as readonly string[]);
      const linhas: Array<any> = [];

      for (const e of empresas || []) {
        const ativa = e.status_empresa === "Ativa";
        const periodosOperacionais = operacionaisPorEmpresa.get(e.id);

        // Inativa sem movimentação no mês → ignorar
        if (!ativa && !periodosOperacionais) continue;

        const periodos = new Set<string>();

        // Período-base configurado na empresa (somente se Ativa)
        if (ativa) {
          let base: string | null = null;
          if (e.tipo_movimentacao === "Diária" && e.data_corte) {
            base = periodoDaDataCorte(e.data_corte);
          } else if (e.periodo_movimentacao) {
            base = e.periodo_movimentacao;
          }
          if (base && PERIODOS_VALIDOS.has(base)) {
            // Pula contratos novos cuja vigência ultrapassa o fim do período no mês
            if (vigenciaAlcancaPeriodo((e as any).data_implantacao, base)) {
              periodos.add(base);
            }
          }
        }

        // Períodos vindos de movimentações operacionais (ativas ou inativas com histórico)
        periodosOperacionais?.forEach((p) => {
          if (PERIODOS_VALIDOS.has(p)) periodos.add(p);
        });

        periodos.forEach((periodo) => {
          const cfg = configPrev.get(`${e.id}|${periodo}`) ?? {};
          const linha: any = {
            empresa_id: e.id,
            mes_referencia: mes,
            periodo,
            dentro_prazo: true,
            responsavel: e.responsavel_contrato ?? null,
            // Defaults explícitos (evita NULL quando outras linhas do batch trazem o campo)
            tipo_analise: cfg.tipo_analise ?? "normal",
            possui_prorrogacao: cfg.possui_prorrogacao ?? false,
            tipo_lancamento: "normal",
          };
          if (cfg.dia_emissao != null) linha.dia_emissao = cfg.dia_emissao;
          if (cfg.tipo_cobranca != null) linha.tipo_cobranca = cfg.tipo_cobranca;
          if (cfg.data_vencimento != null) linha.data_vencimento = cfg.data_vencimento;
          linhas.push(linha);
        });

        // Contrato implantado nesta competência → além da cobrança normal do
        // período, gera a linha de "Primeira mensalidade" (cobrada fora do
        // período de movimentação).
        const impl = (e as any).data_implantacao as string | null;
        if (ativa && impl && impl.slice(0, 7) === mes) {
          // Mesmo que a vigência do contrato ultrapasse o fim do período de
          // movimentação (contrato novo entrando no meio do mês), a Primeira
          // mensalidade deve aparecer: usa o período configurado da empresa.
          const periodosPrimeira = new Set<string>(periodos);
          if (periodosPrimeira.size === 0) {
            let base: string | null = null;
            if (e.tipo_movimentacao === "Diária" && e.data_corte) {
              base = periodoDaDataCorte(e.data_corte);
            } else if (e.periodo_movimentacao) {
              base = e.periodo_movimentacao;
            }
            if (base && PERIODOS_VALIDOS.has(base)) periodosPrimeira.add(base);
          }
          periodosPrimeira.forEach((periodo) => {
            const cfg = configPrev.get(`${e.id}|${periodo}`) ?? {};
            const linha: any = {
              empresa_id: e.id,
              mes_referencia: mes,
              periodo,
              dentro_prazo: true,
              responsavel: e.responsavel_contrato ?? null,
              tipo_analise: cfg.tipo_analise ?? "normal",
              possui_prorrogacao: false,
              tipo_lancamento: "primeira_mensalidade",
            };
            if (cfg.dia_emissao != null) linha.dia_emissao = cfg.dia_emissao;
            linhas.push(linha);
          });
        }
      }

      if (linhas.length === 0) {
        return { inseridas: 0, total: 0 };
      }

      // Dedup em memória (mesma empresa+período pode entrar duas vezes pela junção de fontes)
      const linhasMap = new Map<string, typeof linhas[number]>();
      for (const l of linhas) {
        const k = `${l.empresa_id}|${l.tipo_lancamento}`;
        if (!linhasMap.has(k)) linhasMap.set(k, l);
      }

      const linhasDedup = Array.from(linhasMap.values());

      // Buscar existentes para separar inserções de atualizações.
      // Chave inclui tipo_lancamento — assim a linha "normal" (fechamento) NÃO é
      // considerada existente só porque há uma "primeira_mensalidade" no mesmo período.
      const { data: existentes, error: exErr } = await supabase
        .from("financeiro_movimentacoes")
        .select("id, empresa_id, periodo, tipo_lancamento, data_vencimento, tipo_cobranca, dia_emissao")
        .eq("mes_referencia", mes);
      if (exErr) throw exErr;

      const keyOf = (r: any) => `${r.empresa_id}|${r.tipo_lancamento ?? "normal"}`; // uma linha por contrato+competência+tipo (índice único)
      const existentesMap = new Map(
        (existentes || []).map((r: any) => [keyOf(r), r]),
      );
      const novas = linhasDedup.filter((l) => !existentesMap.has(keyOf(l)));

      // Atualiza linhas já existentes que estejam sem dados que vieram da competência anterior
      for (const l of linhasDedup) {
        const existente: any = existentesMap.get(keyOf(l));
        if (!existente) continue;
        const patch: any = {};
        if (!existente.data_vencimento && l.data_vencimento) patch.data_vencimento = l.data_vencimento;
        if (!existente.tipo_cobranca && l.tipo_cobranca) patch.tipo_cobranca = l.tipo_cobranca;
        if (existente.dia_emissao == null && l.dia_emissao != null) patch.dia_emissao = l.dia_emissao;
        if (Object.keys(patch).length === 0) continue;
        const { error: updErr } = await supabase
          .from("financeiro_movimentacoes")
          .update(patch)
          .eq("id", existente.id);
        if (updErr) throw updErr;
      }

      let inseridas = 0;
      if (novas.length > 0) {
        for (let i = 0; i < novas.length; i += 100) {
          const batch = novas.slice(i, i + 100);
          const { data: ins, error: insErr } = await supabase
            .from("financeiro_movimentacoes")
            .upsert(batch, { onConflict: "empresa_id,mes_referencia,periodo,tipo_lancamento", ignoreDuplicates: true })
            .select("id");
          if (insErr) throw insErr;
          inseridas += ins?.length ?? 0;
        }
      }

      return { inseridas, total: linhasDedup.length };

    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["financeiro"] });
      if (!res || res.total === 0) {
        toast.warning("Nenhuma empresa ativa com período financeiro válido.");
      } else if (res.inseridas === 0) {
        toast.info("Todas as movimentações deste mês já estavam provisionadas.");
      } else {
        toast.success(`${res.inseridas} movimentação(ões) financeira(s) gerada(s).`);
      }
    },
    onError: (e: any) => toast.error("Erro ao provisionar: " + e.message),
  });

  // Auto-provisionamento: contratos recém-implantados (com movimentação operacional
  // no mês, mas ainda sem linha financeira) passam a aparecer sem clique manual.
  const autoProvisionadoRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!user || !canManageFinanceiro) return;
    if (isLoading || provisionarMutation.isPending) return;
    if (autoProvisionadoRef.current.has(mes)) return;
    autoProvisionadoRef.current.add(mes);
    (async () => {
      try {
        const { data: movs } = await supabase
          .from("movimentacoes")
          .select("empresa_id")
          .eq("mes_referencia", mes);
        const comFin = new Set(financeiroRaw.map((f: any) => f.empresa_id));
        const faltando = (movs || []).some((m: any) => !comFin.has(m.empresa_id));
        if (faltando) provisionarMutation.mutate();
      } catch {
        /* noop */
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, canManageFinanceiro, mes, isLoading, financeiroRaw]);



  // Guards de acesso
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-foreground">
        <SigaLoading />
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" replace />;
  if (!canViewFinanceiro) return <Navigate to="/" replace />;

  const handleEdit = (row: FinanceiroRow) => {
    setEditing(row);
    setEditOpen(true);
  };
  const handleCobranca = (row: FinanceiroRow) => {
    setEditing(row);
    setCobOpen(true);
  };

  const handleToggleExpand = async (row: FinanceiroRow) => {
    const key = row.rowKey ?? row.id;
    if (expandedRowId === key) {
      setExpandedRowId(null);
      return;
    }
    anexosSigPorLinha.current.delete(key);
    setExpandedRowId(key);
    await runAnalise(row);
  };

  const handleReanalisar = async (row: FinanceiroRow) => {
    await runAnalise(row, { force: true });
  };

  // Re-executa a análise da linha expandida sempre que os anexos daquela
  // movimentação mudarem (upload/exclusão logo após a linha ter sido aberta).
  // Antes, se o usuário abria a linha antes do upload concluir, a análise
  // ficava travada em "Nenhum Excel anexado" até clicar em Reanalisar.
  const linhaAbertaDisponivel = !!expandedRowId && sortedRows.some((r) => (r.rowKey ?? r.id) === expandedRowId);
  useEffect(() => {
    if (!expandedRowId) return;
    const row = sortedRows.find((r) => (r.rowKey ?? r.id) === expandedRowId);
    if (!row) return;
    const anexosDaLinha = (anexosMap[row.id] || []) as any[];
    const sig = anexosDaLinha
      .filter(anexoEntraAnalise)
      .map((a) => a.storage_path || `${a.nome_arquivo}`)
      .sort()
      .join("|");
    // Compara com os anexos vistos na última vez para esta linha. Ao abrir a
    // linha, a análise já foi disparada pelo clique — aqui só refazemos quando
    // a lista de anexos realmente muda depois disso.
    const anterior = anexosSigPorLinha.current.get(expandedRowId);
    anexosSigPorLinha.current.set(expandedRowId, sig);
    if (anterior === undefined) {
      // Linha restaurada já aberta (ex.: ao recarregar a página): analisa uma vez.
      if (anexosDaLinha.length > 0 && !analisesEmAndamento.current.has(expandedRowId) && !motherAnalysisCache.current.has(row.id)) {
        runAnalise(row);
      }
    } else if (anterior !== sig) {
      runAnalise(row, { force: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expandedRowId, anexosMap, linhaAbertaDisponivel]);

  const handleGerarHistorico = (row: FinanceiroRow, indice?: number) => {
    setHistoricoIndice(indice);
    setHistoricoRow(row);
    setHistoricoDialogOpen(true);
  };

  const handleGerarHistoricoCoparticipacao = (row: FinanceiroRow, indice?: number) => {
    setHistoricoCopIndice(indice);
    setHistoricoCopRow(row);
    setHistoricoCopDialogOpen(true);
  };

  const [historicoAporteRow, setHistoricoAporteRow] = useState<FinanceiroRow | null>(null);
  const [historicoAporteDialogOpen, setHistoricoAporteDialogOpen] = useState(false);
  const handleGerarHistoricoAporte = (row: FinanceiroRow) => {
    setHistoricoAporteRow(row);
    setHistoricoAporteDialogOpen(true);
  };

  const [historicoRetroRow, setHistoricoRetroRow] = useState<FinanceiroRow | null>(null);
  const [historicoRetroDialogOpen, setHistoricoRetroDialogOpen] = useState(false);
  const handleGerarHistoricoRetroativo = (row: FinanceiroRow, indice?: number) => {
    setHistoricoRetroIndice(indice);
    setHistoricoRetroRow(row);
    setHistoricoRetroDialogOpen(true);
  };

  const handleGerarHistoricoComplemento = (row: FinanceiroRow, indice?: number) => {
    setHistoricoCompIndice(indice);
    setHistoricoCompRow(row);
    setHistoricoCompDialogOpen(true);
  };

  // Versão do parser Excel/PDF — bumpar invalida todos os caches em memória.
  const ANALISE_PARSER_VERSION = "38";

  // Computa a análise no NÍVEL DO CONTRATO (financeiro_movimentacoes.id).
  // Faz download/parse dos anexos uma única vez por movimentação e devolve
  // todos os blocos (1 por CNPJ encontrado na planilha). O resultado é cacheado
  // em motherAnalysisCache para ser reutilizado pelas linhas de pagadores.
  const computeMotherAnalysis = async (
    row: FinanceiroRow,
    opts: { force?: boolean } = {},
  ): Promise<{
    key: string;
    resultados: import("@/lib/excel-analysis-utils").AnaliseResultado[];
    comparacoes: import("@/lib/excel-analysis-utils").ComparacaoResultado[];
    notasOrfas: import("@/lib/excel-analysis-utils").NotaOrfa[];
    temXls: boolean;
  } | null> => {
    let anexos = (anexosMap[row.id] || []) as Array<{
      origem?: string | null;
      mime_type: string | null;
      nome_arquivo: string | null;
      storage_path: string | null;
      created_at: string;
      _compartilhado_grupo?: boolean;
      _origem_mov_id?: string;
    }>;
    // Filtragem por CNPJ:
    // - Compartilhados pelo grupo: só analisar se o CNPJ detectado no contrato
    //   de origem pertencer a este contrato (CNPJ próprio ou pagador cadastrado).
    // - Próprios: se o CNPJ já foi detectado e NÃO pertence a este contrato, ignorar
    //   (evita analisar planilha de outra empresa do grupo anexada por engano).
    const cnpjsDoContratoAnalise = cnpjsPorContrato.get(row.id) ?? new Set<string>();
    const filtrarPorCnpj = (a: typeof anexos[number]) => {
      const origemId = a._compartilhado_grupo ? a._origem_mov_id : row.id;
      const key = `${origemId}|${a.nome_arquivo}`;
      const cnpjsDoArquivo = cnpjsPorAnexoOrigem?.get(key);
      if (a._compartilhado_grupo) {
        // Se ainda não temos o CNPJ detectado (o anexo nunca foi analisado no
        // contrato de origem, ex.: planilha/PDF da TW anexada à TECWAY), incluir
        // mesmo assim — o analisador vai detectar o CNPJ pelo conteúdo e a
        // filtragem por pagador (cruzarExcelComPdfs) só vai vincular ao
        // pagador correto. Sem isso, o pagador da TW nunca enxerga o anexo.
        if (!cnpjsDoArquivo || cnpjsDoArquivo.size === 0) return true;
        for (const c of cnpjsDoArquivo) if (cnpjsDoContratoAnalise.has(c)) return true;
        return false;
      }
      if (cnpjsDoArquivo && cnpjsDoArquivo.size > 0) {
        for (const c of cnpjsDoArquivo) if (cnpjsDoContratoAnalise.has(c)) return true;
        // Só descarta se o CNPJ pertence a OUTRO contrato da competência.
        for (const c of cnpjsDoArquivo) if (cnpjsReconhecidos.has(c)) return false;
        return true;
      }
      return true;
    };
    anexos = anexos.filter(filtrarPorCnpj);
    const { isXlsAnexo, isPdfAnexo } = await import("@/lib/financeiro-utils");

    if (anexos.length === 0) {
      await queryClient.invalidateQueries({ queryKey: ["financeiro-anexos-list"] });
      const fresh = (queryClient.getQueryData(["financeiro-anexos-list", movIds.sort().join(","), grupoSignature]) as any) || {};
      anexos = ((fresh[row.id] || []) as typeof anexos).filter(filtrarPorCnpj);
    }

    const xlsAnexos = selecionarAnexosAnalise(anexos as any[]).filter((a: any) => isXlsAnexo(a) && a.storage_path);
    const pdfAnexos = anexos.filter((a) => isPdfAnexo(a) && a.storage_path);
    const tipoAnalise = ((row as any).tipo_analise as string) || "normal";

    const cacheKey =
      [...xlsAnexos, ...pdfAnexos].map((a) => a.storage_path).sort().join("|") +
      `::${tipoAnalise}::v${ANALISE_PARSER_VERSION}`;

    if (!opts.force) {
      const hit = motherAnalysisCache.current.get(row.id);
      if (hit && hit.key === cacheKey) return hit;
    }

    if (xlsAnexos.length === 0) {
      const empty = { key: cacheKey, resultados: [], comparacoes: [], notasOrfas: [], temXls: false };
      motherAnalysisCache.current.set(row.id, empty);
      return empty;
    }

    const {
      analisarExcelFinanceiroPorPagador,
      analisarExcelFinanceiroPorCnpj,
      cruzarExcelComPdfs,
      compararExcelComPdf,
      compararExcelComPdfSimplificado,
      isTaxaAdesao,
    } = await import("@/lib/excel-analysis-utils");
    const { analisarExcelMotoHonda } = await import("@/lib/excel-analysis-moto-honda");
    const { analisarPdfFinanceiro, analisarPdfFinanceiroSimplificado } = await import(
      "@/lib/pdf-analysis-utils"
    );

    // PDFs (análise completa + hash + buffer)
    const pdfResultados = await Promise.all(
      pdfAnexos.map(async (a) => {
        try {
          const { data, error } = await supabase.storage
            .from("anexos-financeiro")
            .download(a.storage_path!);
          if (error) throw error;
          const buf = await data.arrayBuffer();
          const hash = await sha256Hex(buf);
          const r = await analisarPdfFinanceiro(buf);
          return { arquivo: a.nome_arquivo || "PDF", buf, hash, ...r };
        } catch (err: any) {
          toast.error(`Erro ao analisar PDF ${a.nome_arquivo}: ${err.message || err}`);
          return null;
        }
      }),
    );
    const pdfsValidos = pdfResultados.filter((p) => p !== null) as Array<
      import("@/lib/pdf-analysis-utils").AnalisePdfResultado & {
        arquivo: string;
        buf: ArrayBuffer;
        hash: string;
      }
    >;

    const onlyDigitsLocal = (s: string | null | undefined) => (s || "").replace(/\D/g, "");

    // ============ MOTO HONDA: fluxo legado (sem split por CNPJ) ============
    if (tipoAnalise === "moto_honda") {
      const resultados = await Promise.all(
        xlsAnexos.map(async (a) => {
          try {
            const { data, error } = await supabase.storage
              .from("anexos-financeiro")
              .download(a.storage_path!);
            if (error) throw error;
            const buf = await data.arrayBuffer();
            const hash = await sha256Hex(buf);
            const r = await analisarExcelMotoHonda(buf);
            return { pagador: r.nomeTomador || a.nome_arquivo || "Pagador", cnpj: r.cnpj || "", _hash: hash, _arquivo: a.nome_arquivo, ...r };
          } catch (err: any) {
            toast.error(`Erro ao analisar ${a.nome_arquivo}: ${err.message || err}`);
            return {
              pagador: a.nome_arquivo || "Pagador",
              _hash: null as string | null,
              _arquivo: a.nome_arquivo,
              enfermaria: { beneficiarios: 0, mensalidade: 0, total: 0 },
              apartamento: { beneficiarios: 0, mensalidade: 0, total: 0 },
              inclusoes: { quantidade: 0, total: 0 },
              avisos: [`Falha ao ler arquivo: ${err.message || err}`],
            };
          }
        }),
      );

      const useSimplificado =
        pdfsValidos.length > 0 &&
        pdfsValidos.every((p) => {
          const semDetalhes =
            (!p.enfermaria || (p.enfermaria.total === 0 && p.enfermaria.beneficiarios === null)) &&
            (!p.apartamento || (p.apartamento.total === 0 && p.apartamento.beneficiarios === null));
          return semDetalhes;
        });

      let comparacoes: any[] = [];
      if (pdfsValidos.length === 0) {
        comparacoes = [];
      } else if (useSimplificado) {
        const pdfsSimples = await Promise.all(
          pdfsValidos.map(async (p) => {
            const r = await analisarPdfFinanceiroSimplificado(p.buf);
            return { arquivo: p.arquivo, tomadorCnpj: p.tomadorCnpj, ...r };
          }),
        );
        comparacoes = resultados.map((excel, idx) => {
          const pdf = pdfsSimples[idx] ?? pdfsSimples[0] ?? null;
          return compararExcelComPdfSimplificado(excel, pdf);
        });
      } else {
        comparacoes = resultados.map((excel, idx) => {
          const pdf = pdfsValidos[idx] ?? pdfsValidos[0] ?? null;
          return compararExcelComPdf(excel, pdf, tipoAnalise);
        });
      }


      const out = {
        key: cacheKey,
        resultados: resultados as any,
        comparacoes: comparacoes as any,
        notasOrfas: [] as any,
        temXls: true,
      };
      motherAnalysisCache.current.set(row.id, out);
      return out;
    }

    // ============ FLUXO NORMAL: agrupamento por CNPJ ============
    let blocosTotais: import("@/lib/excel-analysis-utils").AnalisePorCnpj[] = [];
    const falhasDownload: string[] = [];
    const metaByCnpj = new Map<string, { hashExcel: string | null; arquivo: string | null }>();
    // Marca blocos originados de anexos compartilhados pelo grupo — eles só
    // podem ser exibidos nesta linha se o CNPJ pertencer a este contrato
    // (CNPJ próprio ou pagador cadastrado). Assim a CALLIDUS não exibe a
    // análise da TEC TOY / TA NA PORTA apenas por estarem no mesmo grupo.
    const blocoCompartilhado = new Map<import("@/lib/excel-analysis-utils").AnalisePorCnpj, boolean>();

    // Baixa todas as planilhas ao mesmo tempo; a leitura segue na ordem dos anexos.
    const downloadsXls = xlsAnexos.map((a) =>
      supabase.storage
        .from("anexos-financeiro")
        .download(a.storage_path!)
        .then(async ({ data, error }) => {
          if (error) throw error;
          return data.arrayBuffer();
        }),
    );
    downloadsXls.forEach((d) => d.catch(() => undefined));
    for (let ix = 0; ix < xlsAnexos.length; ix++) {
      const a = xlsAnexos[ix];
      try {
        const buf = await downloadsXls[ix];
        const hash = await sha256Hex(buf);
        const blocos = await analisarExcelFinanceiroPorCnpj(buf);
        blocos.forEach((b) => {
          blocosTotais.push(b);
          blocoCompartilhado.set(b, !!a._compartilhado_grupo);
          const key = b.cnpj || `__nome::${b.nome}`;
          if (!metaByCnpj.has(key)) {
            metaByCnpj.set(key, { hashExcel: hash, arquivo: a.nome_arquivo ?? null });
          }
        });
      } catch (err: any) {
        falhasDownload.push(a.nome_arquivo || "arquivo");
        toast.error(`Erro ao analisar ${a.nome_arquivo}: ${err.message || err}`);
      }
    }

    const totalBlocosAntes = blocosTotais.length;
    if (cnpjsDoContratoAnalise.size > 0) {
      blocosTotais = blocosTotais.filter((b) => {
        if (!blocoCompartilhado.get(b)) return true;
        const cnpjBloco = onlyDigitsLocal(b.cnpj);
        return !!cnpjBloco && cnpjsDoContratoAnalise.has(cnpjBloco);
      });
    }
    // Planilhas extras sem layout de faturamento (sem CNPJ e sem valores) não
    // contam como pagador quando outra planilha do contrato foi lida.
    const blocoVazio = (b: import("@/lib/excel-analysis-utils").AnalisePorCnpj) =>
      !onlyDigitsLocal(b.cnpj) &&
      !b.enfermaria?.total && !b.apartamento?.total && !b.inclusoes?.total &&
      !b.retroativas?.total && !b.totalDeclaradoExcel;
    if (blocosTotais.some((b) => !blocoVazio(b))) {
      blocosTotais = blocosTotais.filter((b) => !blocoVazio(b));
    }
    const houveDescarte = blocosTotais.length < totalBlocosAntes;

    if (blocosTotais.length === 0) {
      if (houveDescarte) {
        // Todos os blocos eram de outros pagadores do grupo — nada a analisar aqui.
        const vazio = { key: cacheKey, resultados: [], comparacoes: [], notasOrfas: [], temXls: false };
        motherAnalysisCache.current.set(row.id, vazio);
        return vazio;
      }
      const r = await (async () => {
        const a = xlsAnexos[0];
        const { data } = await supabase.storage.from("anexos-financeiro").download(a.storage_path!);
        const buf = await data!.arrayBuffer();
        return analisarExcelFinanceiroPorPagador(buf);
      })().catch(() => null);
      const resultados = r
        ? [{ pagador: row.empresa_nome, ...r, _hash: null, _arquivo: xlsAnexos[0]?.nome_arquivo ?? null } as any]
        : falhasDownload.length > 0
        ? [
            {
              pagador: row.empresa_nome,
              cnpj: "",
              enfermaria: { beneficiarios: 0, mensalidade: 0, total: 0 },
              apartamento: { beneficiarios: 0, mensalidade: 0, total: 0 },
              inclusoes: { quantidade: 0, total: 0 },
              avisos: [
                `Não foi possível abrir ${falhasDownload.length === 1 ? "o anexo" : "os anexos"} ${falhasDownload.join(", ")} — o arquivo não está mais disponível no armazenamento. Reenvie a planilha para refazer a análise.`,
              ],
              _hash: null,
              _arquivo: falhasDownload[0] ?? null,
            } as any,
          ]
        : [];
      const out = { key: cacheKey, resultados, comparacoes: [], notasOrfas: [], temXls: true };
      motherAnalysisCache.current.set(row.id, out);
      return out;
    }

    const { comparacoes, notasOrfas } = cruzarExcelComPdfs(blocosTotais, pdfsValidos, tipoAnalise);

    const resultados: import("@/lib/excel-analysis-utils").AnaliseResultado[] = blocosTotais.map(
      (b, i) => {
        const key = b.cnpj || `__nome::${b.nome}`;
        const meta = metaByCnpj.get(key);
        const cmp: any = comparacoes[i] ?? null;
        const avisos: string[] = [...(b.avisos || [])];

        // Aviso quando há PDFs de NOTA FISCAL anexados, mas nenhum casou com este bloco
        // do Excel. PDFs que não são NFS-e (ex.: "Cobrança Retroativa") são ignorados aqui.
        const pdfsNotaFiscal = pdfsValidos.filter(
          (p) => !!p.nfNumero || !!onlyDigitsLocal(p.tomadorCnpj),
        );
        if (pdfsNotaFiscal.length > 0 && !cmp?.arquivoPdf) {
          // Suprime o aviso quando a empresa tem regra "agrupar por nome"
          // (ex.: Pioneiro Combustíveis) e o bloco/tomador combina com o padrão:
          // nesses contratos os Excels/PDFs são compartilhados entre múltiplos
          // pagadores e a divergência de CNPJ é esperada/intencional.
          const _norm = (s: string) =>
            (s || "")
              .toString()
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .toLowerCase()
              .trim();
          const _padroes = getForceGroupByNamePatterns();
          const _empresaTemRegra = _padroes.some((p) =>
            _norm(row.empresa_nome || "").includes(p),
          );
          const _blocoCombinaRegra = _padroes.some((p) =>
            _norm(b.nomeExibicao || b.nome || "").includes(p),
          );
          const _algumPdfCombinaRegra = pdfsNotaFiscal.some((p) =>
            _padroes.some((pat) => _norm(p.tomadorNome || "").includes(pat)),
          );
          const suprimir =
            _empresaTemRegra && (_blocoCombinaRegra || _algumPdfCombinaRegra);
          if (!suprimir) {
            const tomadores = pdfsNotaFiscal
              .map((p) => {
                const cnpjFmt = p.tomadorCnpj
                  ? `${p.tomadorCnpj.slice(0, 2)}.${p.tomadorCnpj.slice(2, 5)}.${p.tomadorCnpj.slice(5, 8)}/${p.tomadorCnpj.slice(8, 12)}-${p.tomadorCnpj.slice(12)}`
                  : "(sem CNPJ)";
                return `${p.tomadorNome || p.arquivo} — ${cnpjFmt}`;
              })
              .join("; ");
            avisos.push(
              `Anexo não confere: o tomador do PDF (${tomadores}) é diferente do pagador do Excel. ` +
                `Por isso a Análise Completa não pode ser realizada para esta linha.`,
            );
          }
        }

        const out: any = {
          pagador: b.nomeExibicao,
          cnpj: b.cnpj,
          nomeExibicao: b.nomeExibicao,
          enfermaria: b.enfermaria,
          apartamento: b.apartamento,
          inclusoes: b.inclusoes,
          avisos,
          _hash: meta?.hashExcel ?? null,
          _arquivo: meta?.arquivo ?? null,
        };
        if (b.retroativas) out.retroativas = b.retroativas;
        if (b.exclusoes) out.exclusoes = b.exclusoes;
        if (b.devolucoes) out.devolucoes = b.devolucoes;
        if (b.permuta) out.permuta = b.permuta;
        if (b.taxaAdesao) out.taxaAdesao = b.taxaAdesao;
        if (b.faixasEtarias) out.faixasEtarias = b.faixasEtarias;
        if (b.coparticipacao) out.coparticipacao = b.coparticipacao;
        if ((b as any).complemento) out.complemento = (b as any).complemento;
        return out;
      },
    );

    // Observação: não sintetizamos mais "Taxa de Adesão" a partir do tipo_cobranca.
    // A linha "Taxa de Adesão" só aparecerá quando o próprio Excel contiver adesão.



    const out = { key: cacheKey, resultados, comparacoes, notasOrfas, temXls: true };
    motherAnalysisCache.current.set(row.id, out);

    // Persistência em background — 1 registro por CNPJ
    const extraCompleto = { resultados, comparacoes, notasOrfas };
    Promise.all(
      resultados.map((r: any, i) => {
        const cmp = comparacoes[i] ?? null;
        const cmpAny = cmp as any;
        const pdfMatch = pdfsValidos.find(
          (p) => r?.cnpj && onlyDigitsLocal(p.tomadorCnpj) === r.cnpj,
        );
        return salvarAnalise({
          empresa_id: row.empresa_id,
          financeiro_movimentacao_id: row.id,
          pagador_id: null,
          pagador_nome: r?.nomeExibicao ?? r?.pagador ?? null,
          pagador_cnpj: r?.cnpj ? onlyDigitsLocal(r.cnpj) : null,
          mes_referencia: row.mes_referencia,
          periodo: row.periodo,
          tipo_analise: tipoAnalise,
          hash_excel: (r?._hash as string | null) ?? null,
          hash_pdf: pdfMatch?.hash ?? null,
          nome_arquivo_excel: r?._arquivo ?? null,
          nome_arquivo_pdf: cmpAny?.arquivoPdf ?? null,
          resultado: r,
          comparacao: cmp,
          resultadoCompletoExtra: i === 0 ? extraCompleto : undefined,
        });
      }),
    ).catch((persistErr) => {
      console.warn("[financeiro] persist analise falhou:", persistErr);
    });

    return out;
  };

  // Filtra os blocos por CNPJ do pagador (ou pelo nome quando não há CNPJ).
  // Se nenhum bloco corresponder, devolve um placeholder com aviso para o usuário.
  const filtrarPorPagador = (
    mother: {
      resultados: import("@/lib/excel-analysis-utils").AnaliseResultado[];
      comparacoes: import("@/lib/excel-analysis-utils").ComparacaoResultado[];
    },
    row: FinanceiroRow,
  ): {
    resultados: import("@/lib/excel-analysis-utils").AnaliseResultado[];
    comparacoes: import("@/lib/excel-analysis-utils").ComparacaoResultado[];
  } => {
    const onlyDigits = (s: string | null | undefined) => (s || "").replace(/\D/g, "");
    const normTxt = (s: string | null | undefined) =>
      (s || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();
    const cnpjAlvo = onlyDigits(row.empresa_cnpj);
    const nomeAlvo = normTxt(row.empresa_nome);

    const indices: number[] = [];
    mother.resultados.forEach((r, i) => {
      const rcnpj = onlyDigits((r as any).cnpj);
      if (cnpjAlvo && rcnpj) {
        if (rcnpj === cnpjAlvo) indices.push(i);
        return;
      }
      // Fallback por nome quando o CNPJ do pagador não foi cadastrado
      if (!cnpjAlvo && nomeAlvo) {
        const rnome = normTxt((r as any).pagador || (r as any).nomeExibicao);
        if (rnome && (rnome === nomeAlvo || rnome.includes(nomeAlvo) || nomeAlvo.includes(rnome))) {
          indices.push(i);
        }
      }
    });

    // Fallback por sobreposição de tokens quando a empresa tem regra
    // "agrupar_por_nome" (ex.: Jabil): CNPJs do Excel podem não bater com o
    // cadastro, mas queremos casar matriz↔matriz e filial↔filial pelo nome.
    if (indices.length === 0 && nomeAlvo) {
      const padroes = getForceGroupByNamePatterns();
      const empresaTemRegra = padroes.some((p) => nomeAlvo.includes(p));
      const algumBlocoTemRegra = padroes.some((p) =>
        mother.resultados.some((r) =>
          normTxt((r as any).pagador || (r as any).nomeExibicao).includes(p),
        ),
      );
      if (empresaTemRegra || algumBlocoTemRegra) {
        const tokens = (s: string) =>
          new Set(s.split(/[^a-z0-9]+/i).filter((t) => t.length >= 2));
        const alvoTokens = tokens(nomeAlvo);
        let melhorScore = -Infinity;
        let melhorIdx = -1;
        mother.resultados.forEach((r, i) => {
          const bcnpj = onlyDigits((r as any).cnpj);
          // Ignora blocos que pertencem a outros pagadores cadastrados com CNPJ exato
          if (bcnpj && cnpjAlvo && bcnpj !== cnpjAlvo) {
            // ainda pode ser candidato se a regra manda agrupar por nome
          }
          const bnome = normTxt((r as any).pagador || (r as any).nomeExibicao);
          if (!bnome) return;
          const btokens = tokens(bnome);
          // score = tokens em comum − 0.5 × tokens extras no bloco (favorece
          // matriz para empresa-matriz e filial para empresa-filial)
          let comum = 0;
          alvoTokens.forEach((t) => { if (btokens.has(t)) comum++; });
          const extras = Array.from(btokens).filter((t) => !alvoTokens.has(t)).length;
          const score = comum - extras * 0.5;
          if (score > melhorScore && comum > 0) {
            melhorScore = score;
            melhorIdx = i;
          }
        });
        if (melhorIdx >= 0) indices.push(melhorIdx);
      }
    }



    if (indices.length === 0) {
      // Quando a linha representa a empresa-mãe (sem pagador específico) e não
      // achamos bloco com CNPJ exato, antes devolvíamos TODOS os blocos da
      // planilha — porém isso fazia a matriz "herdar" os dados de uma filial
      // cadastrada separadamente. Agora ignoramos blocos cujo CNPJ pertença a
      // outro pagador registrado da mesma empresa.
      const pagadoresEmpresa = (pagadoresCadastradosMap[row.empresa_id] || [])
        .filter((p) => p.ativo);
      const cnpjsOutrosPagadores = new Set(
        pagadoresEmpresa
          .map((p) => onlyDigits(p.cnpj))
          .filter((c) => c && c !== cnpjAlvo),
      );

      if (!row.pagador_id && mother.resultados.length > 0) {
        const fmtCnpj = (d: string) =>
          d.length === 14
            ? `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`
            : d;
        const blocosUtilizaveis = mother.resultados.filter((r: any) => {
          const bc = onlyDigits(r?.cnpj);
          return !bc || !cnpjsOutrosPagadores.has(bc);
        });

        if (blocosUtilizaveis.length > 0) {
        const normalizar = (s: string) =>
          (s || "")
            .toString()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim();
        const padroesAgrupar = getForceGroupByNamePatterns();
        const empresaTemRegra = padroesAgrupar.some((p) => {
          const n = normalizar(row.empresa_nome || "");
          return n.includes(p);
        });
        const resultadosComAviso = blocosUtilizaveis.map((r: any) => {
          const blocoCnpj = onlyDigits(r?.cnpj);
          const blocoNome = r?.nomeExibicao || r?.pagador || "—";
          const mesmoCnpj = !!blocoCnpj && !!cnpjAlvo && blocoCnpj === cnpjAlvo;
          if (mesmoCnpj) return r;
          // Suprime aviso de CNPJ divergente quando o pagador combina com
          // uma regra "agrupar por nome" (ex.: Pioneiro Combustíveis): a
          // divergência de CNPJ é esperada e intencional.
          const blocoCombinaRegra = padroesAgrupar.some((p) =>
            normalizar(blocoNome).includes(p),
          );
          if (empresaTemRegra && blocoCombinaRegra) return r;
          const aviso =
            `Atenção: CNPJ ${blocoCnpj ? fmtCnpj(blocoCnpj) : "(não informado)"} (tomador "${blocoNome}") ` +
            `pertence a outra empresa — não confere com o CNPJ do contrato ` +
            `${cnpjAlvo ? fmtCnpj(cnpjAlvo) : "(não cadastrado)"} (${row.empresa_nome}). ` +
            `A análise foi feita com os dados encontrados na planilha/PDF.`;
          return { ...r, avisos: [...(r?.avisos || []), aviso] };
        });
          return {
            resultados: resultadosComAviso,
            comparacoes: mother.comparacoes.slice(),
          };
        }
        // todos os blocos pertencem a outros pagadores cadastrados → cai no
        // placeholder abaixo.
      }



      // Sem bloco correspondente — devolve placeholder informando ao usuário
      const placeholder: any = {
        pagador: row.empresa_nome,
        cnpj: cnpjAlvo || "",
        nomeExibicao: row.empresa_nome,
        enfermaria: { beneficiarios: 0, mensalidade: 0, total: 0 },
        apartamento: { beneficiarios: 0, mensalidade: 0, total: 0 },
        inclusoes: { quantidade: 0, total: 0 },
        avisos: [
          cnpjAlvo
            ? `CNPJ ${row.empresa_cnpj} não localizado na planilha do contrato — os dados encontrados pertencem a outro pagador cadastrado.`
            : "Pagador sem CNPJ cadastrado — não foi possível casar com a planilha.",
        ],
      };
      return { resultados: [placeholder], comparacoes: mother.comparacoes.slice() };
    }



    return {
      resultados: indices.map((i) => mother.resultados[i]),
      comparacoes: indices.map((i) => mother.comparacoes[i]).filter(Boolean) as any,
    };
  };

  const runAnalise = async (
    row: FinanceiroRow,
    opts: { force?: boolean } = {},
  ) => {
    const rowKey = row.rowKey ?? row.id;

    // Cache de tela: evita reset desnecessário
    const cachedRow = analiseResultados[rowKey];

    setAnaliseLoading((prev) => ({ ...prev, [rowKey]: true }));
    analisesEmAndamento.current.add(rowKey);
    try {
      const mother = await computeMotherAnalysis(row, opts);
      if (!mother) return;

      // Sem Excel anexado em nenhum nível do contrato
      if (!mother.temXls) {
        setAnaliseResultados((prev) => ({ ...prev, [rowKey]: [] }));
        setAnaliseComparacoes((prev) => ({ ...prev, [rowKey]: [] }));
        setAnaliseNotasOrfas((prev) => ({ ...prev, [rowKey]: [] }));
        return;
      }

      // Pula re-renderização se já está com o mesmo cache key
      if (!opts.force && cachedRow && (cachedRow as any)._key === mother.key) {
        return;
      }

      // Toda linha = 1 pagador individual. Sempre filtra pelo CNPJ da própria linha.
      const filtrado = filtrarPorPagador(mother, row);
      const resFiltrados = filtrado.resultados.slice();
      Object.defineProperty(resFiltrados, "_key", { value: mother.key, enumerable: false });
      setAnaliseResultados((prev) => ({ ...prev, [rowKey]: resFiltrados }));
      setAnaliseComparacoes((prev) => ({ ...prev, [rowKey]: filtrado.comparacoes }));
      setAnaliseNotasOrfas((prev) => ({ ...prev, [rowKey]: [] }));

    } finally {
      analisesEmAndamento.current.delete(rowKey);
      setAnaliseLoading((prev) => (prev[rowKey] ? { ...prev, [rowKey]: false } : prev));
    }
  };



  const [isExportingErros, setIsExportingErros] = useState(false);
  const handleExportErros = async () => {
    setIsExportingErros(true);
    try {
      const fmtMoney = (n: number | null | undefined) =>
        n === null || n === undefined || isNaN(n as number)
          ? "—"
          : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n as number);
      const fmtNum = (n: number | null | undefined) =>
        n === null || n === undefined || isNaN(n as number) ? "—" : String(n);

      // Carrega análises com erro persistidas no banco para o mês atual
      const analises = await listarAnalisesComErro(mes);
      if (analises.length === 0) {
        toast.success("Nenhuma divergência encontrada — todas as análises estão OK.");
        return;
      }

      type Linha = {
        empresa: string;
        contrato: string;
        cnpj: string;
        pagador: string;
        mes: string;
        campo: string;
        valor_excel: string;
        valor_pdf: string;
        mensagem: string;
      };
      const linhas: Linha[] = [];

      for (const a of analises) {
        const emp = empresasMap[a.empresa_id];
        for (const d of a.divergencias || []) {
          const isMoney = !/benefici/i.test(d.campo);
          linhas.push({
            empresa: emp?.nome || "",
            contrato: emp?.codigo || "",
            cnpj: emp?.cnpj || "",
            pagador: a.pagador_nome || emp?.nome || "",
            mes: formatMesReferencia(a.mes_referencia),
            campo: d.campo,
            valor_excel: isMoney ? fmtMoney(d.valor_excel) : fmtNum(d.valor_excel),
            valor_pdf: isMoney ? fmtMoney(d.valor_pdf) : fmtNum(d.valor_pdf),
            mensagem: d.mensagem,
          });
        }
      }

      if (linhas.length === 0) {
        toast.success("Nenhuma divergência encontrada — todas as análises estão OK.");
        return;
      }

      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet("Erros de Análise");
      ws.columns = [
        { header: "Empresa", key: "empresa", width: 38 },
        { header: "Contrato", key: "contrato", width: 14 },
        { header: "CNPJ", key: "cnpj", width: 20 },
        { header: "Pagador", key: "pagador", width: 38 },
        { header: "Mês", key: "mes", width: 12 },
        { header: "Campo", key: "campo", width: 32 },
        { header: "Valor Excel", key: "valor_excel", width: 18 },
        { header: "Valor PDF", key: "valor_pdf", width: 18 },
        { header: "Mensagem", key: "mensagem", width: 60 },
      ];
      ws.getRow(1).font = { bold: true };
      linhas.forEach((l) => ws.addRow(l));

      const buf = await wb.xlsx.writeBuffer();
      const blob = new Blob([buf], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `financeiro-erros-${mes}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`${linhas.length} erro(s) exportado(s).`);
    } catch (e: any) {
      toast.error("Falha ao exportar erros: " + (e?.message || e));
    } finally {
      setIsExportingErros(false);
    }
  };

  const handleExportAuditoriaAnexos = async () => {
    setIsExportingAuditoria(true);
    try {
      const filteredMovIds = new Set(filteredRows.map((r) => r.id));
      type LinhaAud = {
        empresa: string; contrato: string; cnpj: string; competencia: string; periodo: string;
        tipo_anexo: string; nome_arquivo: string; anexado_por: string; data_hora: string; origem: string;
      };
      const linhas: LinhaAud[] = [];
      const empById: Record<string, FinanceiroRow> = {};
      filteredRows.forEach((r) => { empById[r.id] = r; });

      Object.entries(anexosMap).forEach(([movId, list]) => {
        if (!filteredMovIds.has(movId)) return;
        const row = empById[movId];
        if (!row) return;
        (list as any[]).forEach((a) => {
          if (filtroAnexadoPor && a.uploaded_by !== filtroAnexadoPor) return;
          const tipo = classifyAnexoTipo(a.nome_arquivo, a.mime_type);
          if (filtroTipoAnexo && tipo !== filtroTipoAnexo) return;
          linhas.push({
            empresa: row.empresa_nome,
            contrato: row.empresa_codigo || "",
            cnpj: row.empresa_cnpj || "",
            competencia: formatMesReferencia(row.mes_referencia),
            periodo: row.periodo || "",
            tipo_anexo: tipo,
            nome_arquivo: a.nome_arquivo || "",
            anexado_por: a.uploaded_by ? (allUploaderMap[a.uploaded_by] || "—") : "—",
            data_hora: a.created_at ? new Date(a.created_at).toLocaleString("pt-BR") : "",
            origem: a.origem || "normal",
          });
        });
      });

      if (linhas.length === 0) {
        toast.warning("Nenhum anexo para auditar com os filtros atuais");
        return;
      }

      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet("Auditoria de Anexos");
      ws.columns = [
        { header: "Empresa", key: "empresa", width: 38 },
        { header: "Contrato", key: "contrato", width: 14 },
        { header: "CNPJ", key: "cnpj", width: 20 },
        { header: "Competência", key: "competencia", width: 14 },
        { header: "Período", key: "periodo", width: 12 },
        { header: "Tipo do anexo", key: "tipo_anexo", width: 24 },
        { header: "Nome do arquivo", key: "nome_arquivo", width: 50 },
        { header: "Anexado por", key: "anexado_por", width: 28 },
        { header: "Data/Hora", key: "data_hora", width: 22 },
        { header: "Origem", key: "origem", width: 14 },
      ];
      ws.getRow(1).font = { bold: true };
      ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: 10 } };
      ws.views = [{ state: "frozen", ySplit: 1 }];
      linhas.forEach((l) => ws.addRow(l));

      const buf = await wb.xlsx.writeBuffer();
      const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `auditoria-anexos-${mes}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`${linhas.length} anexo(s) exportado(s).`);
    } catch (e: any) {
      toast.error("Falha ao exportar auditoria: " + (e?.message || e));
    } finally {
      setIsExportingAuditoria(false);
    }
  };

  const handleExport = async () => {
    if (filteredRows.length === 0) {
      toast.warning("Nenhum registro para exportar com os filtros atuais");
      return;
    }
    setIsExporting(true);
    try {
      const headers = [
        "Empresa",
        "Contrato",
        "CNPJ",
        "PERÍODO DE MOVIMENTAÇÃO",
        "Responsável",
        "TIPO DE MOVIMENTAÇÃO",
        "Status",
        "Envio nota",
        "Vencimento",
        "Anexos",
        "Cobrança registrada",
      ];

      const dataRows = filteredRows.map((r) => [
        r.empresa_nome,
        r.empresa_codigo || "",
        r.empresa_cnpj || "",
        r.periodo_corte,
        r.responsavel || "",
        r.tipo_cobranca || "",
        r.status,
        formatDateBR(r.data_envio_nota),
        formatDateBR(r.data_vencimento),
        r.anexos_count,
        r.cobranca_registrada ? "Sim" : "Não",
      ]);

      const totals = {
        enviadas: filteredRows.filter((r) => r.status === "Enviada").length,
        aguardando: filteredRows.filter((r) => r.status === "Aguardando nota").length,
        pendentes: filteredRows.filter((r) => r.status === "Pendente").length,
        foraPrazo: filteredRows.filter((r) => r.status === "Fora do prazo").length,
        anexos: filteredRows.reduce((s, r) => s + r.anexos_count, 0),
        cobrancas: filteredRows.filter((r) => r.cobranca_registrada).length,
      };

      const totalRow = [
        `TOTAL (${filteredRows.length} registros)`,
        "",
        "",
        "",
        "",
        "",
        `Enviadas: ${totals.enviadas} | Aguardando: ${totals.aguardando} | Pendentes: ${totals.pendentes} | Fora do prazo: ${totals.foraPrazo}`,
        "",
        "",
        totals.anexos,
        totals.cobrancas,
      ];

      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet("Financeiro");

      ws.columns = [
        { width: 38 }, // Empresa
        { width: 14 }, // Contrato
        { width: 20 }, // CNPJ
        { width: 22 }, // Período / Corte
        { width: 22 }, // Responsável
        { width: 16 }, // Tipo
        { width: 18 }, // Status
        { width: 14 }, // Envio nota
        { width: 14 }, // Vencimento
        { width: 10 }, // Anexos
        { width: 20 }, // Cobrança
      ];

      const headerRow = ws.addRow(headers);
      headerRow.font = { bold: true };

      dataRows.forEach((r) => ws.addRow(r));
      ws.addRow([]);
      const totRow = ws.addRow(totalRow);
      totRow.font = { bold: true };

      const today = new Date();
      const stamp = `${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, "0")}${String(today.getDate()).padStart(2, "0")}`;
      const filename = `financeiro_${mes}_${stamp}.xlsx`;

      const buf = await wb.xlsx.writeBuffer();
      const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Arquivo exportado: ${filteredRows.length} registro(s)`);
    } catch (e: any) {
      toast.error("Erro ao exportar: " + (e?.message || "falha desconhecida"));
    } finally {
      setIsExporting(false);
    }
  };

  const [relatorioAnaliseOpen, setRelatorioAnaliseOpen] = useState(false);


  const editingNome = editing ? empresasMap[editing.empresa_id]?.nome : undefined;

  return (
    <>
      <div className="space-y-6 p-4 md:p-6">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">Financeiro</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">Faturamento</h1>
            <div className="mt-2 flex items-center gap-2">
              <span className="h-0.5 w-8 rounded-full bg-primary" aria-hidden="true" />
              <p className="text-sm text-muted-foreground">
                {filteredRows.length} registro(s) encontrado(s) · {formatMesReferencia(mes)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExport}
              disabled={isExporting || isLoading}
              className="gap-1.5 rounded-lg"
            >
              <Download className={`h-3.5 w-3.5 ${isExporting ? "animate-pulse" : ""}`} />
              {isExporting ? "Exportando..." : "Exportar Excel"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRelatorioAnaliseOpen(true)}
              className="gap-1.5 rounded-lg"
              title="Análise completa em PDF com filtros de competência, dia de emissão, tipo e status"
            >
              <FileText className="h-3.5 w-3.5" />
              Relatório PDF
            </Button>


            <Button
              variant="outline"
              size="sm"
              onClick={() => setRegrasEmpresariaisOpen(true)}
              className="gap-1.5 rounded-lg"
              title="Regras especiais aplicadas durante a análise (ex.: Pioneiro)"
            >
              <Building2 className="h-3.5 w-3.5" />
              Regras Empresariais
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOrbitOpen(true)}
              className="gap-1.5 rounded-lg"
              title="Enviar empresas do período para o Orbit"
            >
              <Send className="h-3.5 w-3.5" />
              Orbit
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setHistoricoOpen(true)}
              className="gap-1.5 rounded-lg"
              title="Ver histórico de análises Excel × PDF salvas"
            >
              <History className="h-3.5 w-3.5" />
              Histórico
            </Button>
            {canManageFinanceiro && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setImportPagadoresOpen(true)}
                className="gap-1.5 rounded-lg"
                title="Importar pagadores via Excel"
              >
                <Upload className="h-3.5 w-3.5" />
                Importar pagadores
              </Button>
            )}
            {canManageFinanceiro && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => provisionarMutation.mutate()}
                disabled={provisionarMutation.isPending}
                className="gap-1.5 rounded-lg"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${provisionarMutation.isPending ? "animate-spin" : ""}`}
                />
                {provisionarMutation.isPending ? "Gerando..." : "Gerar movimentações"}
              </Button>
            )}
          </div>
        </div>

        {/* Banner cobranças abertas */}
        {cobrancasAbertas.length > 0 && (
          <Alert className="border-warning/50 bg-warning/10">
            <Bell className="h-4 w-4 text-warning" />
            <AlertTitle className="text-warning">
              {cobrancasAbertas.length} cobrança(s) aberta(s)
            </AlertTitle>
            <AlertDescription className="text-foreground/80">
              Existem cobranças pendentes de resolução para o período selecionado.
            </AlertDescription>
          </Alert>
        )}

        {/* KPIs full width */}
        <KpiCards {...kpis} />

        {/* Período + Reajuste/Cobrança + Formatador de faturamento */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 min-w-0 space-y-4">
            <PeriodSummary
              countByPeriodo={countByPeriodo}
              selected={filtroPeriodo}
              onSelect={setFiltroPeriodo}
            />
            <ReajusteCobrancaRetroativa competencia={mes} />
          </div>
          {canManageFinanceiro && (
            <div className="lg:col-span-1 min-w-0">
              <FormatarFaturamentoCard />
            </div>
          )}
        </div>


        {/* Filtros da tabela */}
        <Card className="rounded-xl shadow-sm">
          {(filtroGrupo || faturandoRows.length > 0) && (
            <div className="px-4 pt-4 flex flex-wrap gap-2">
              {filtroGrupo && (
                <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs text-primary">
                  <Users className="h-3 w-3" />
                  <span>
                    Visualizando grupo:{" "}
                    <strong>
                      {(gruposAtivos ?? []).find((g) => g.id === filtroGrupo)?.nome_grupo ?? "—"}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setFiltroGrupo(null)}
                    className="ml-1 rounded-full p-0.5 hover:bg-primary/20"
                    title="Limpar filtro de grupo"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}
              {(() => {
                const rowsById = new Map(faturandoRows.map((r) => [r.empresa_id, r]));
                const renderedEmpresas = new Set<string>();
                const renderedGrupos = new Set<string>();

                const ativarFiltroEmpresa = (empresaId: string) => {
                  const willActivate = filtroAcompanhamento !== empresaId;
                  if (willActivate) {
                    setFiltroStatus([]);
                    setFiltroTipo([]);
                    setFiltroEmissao([]);
                    setSomenteOverdue(false);
                    setFiltroPeriodo(null);
                    setFiltroGrupo(null);
                    setBusca("");
                    setFiltroAnexadoPor(null);
                    setFiltroTipoAnexo(null);
                    setFiltroAcompanhamento(empresaId);
                  } else {
                    setFiltroAcompanhamento(null);
                  }
                };

                const agruparPorStatus = async (status: string) => {
                  const ids = faturandoRows
                    .filter((x) => x.status === status)
                    .map((x) => x.empresa_id);
                  if (ids.length < 2) {
                    toast.info("É necessário ao menos 2 empresas com este status.");
                    return;
                  }
                  // remove os ids de grupos existentes
                  for (const g of chipGrupos) {
                    const restante = g.empresaIds.filter((id) => !ids.includes(id));
                    if (restante.length === g.empresaIds.length) continue;
                    if (restante.length < 2) {
                      await supabase.from("financeiro_chip_grupos" as any).delete().eq("id", g.id);
                    } else {
                      await supabase
                        .from("financeiro_chip_grupos" as any)
                        .update({ empresa_ids: restante })
                        .eq("id", g.id);
                    }
                  }
                  const { data, error } = await supabase
                    .from("financeiro_chip_grupos" as any)
                    .insert({ competencia: mes, empresa_ids: ids, created_by: user?.id ?? null })
                    .select("id")
                    .single();
                  if (error) {
                    toast.error("Não foi possível agrupar: " + error.message);
                    return;
                  }
                  if (data) setGrupoExpandidoId((data as any).id);
                  invalidateGrupos();
                  toast.success(`${ids.length} chips agrupados (${labelStatusFinanceiro(status as any)}).`);
                };

                const renderChipEmpresa = (r: FinanceiroRow, opts?: { dentroDeGrupo?: boolean }) => {
                  const ativo = filtroAcompanhamento === r.empresa_id;
                  const isDragOver = dragOverChipId === r.empresa_id;
                  const qtdMesmoStatus = faturandoRows.filter((x) => x.status === r.status).length;
                  return (
                    <ContextMenu key={r.empresa_id}>
                      <ContextMenuTrigger asChild>
                    <div

                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("application/x-fin-chip", r.empresa_id);
                        e.dataTransfer.effectAllowed = "move";
                      }}
                      onDragOver={(e) => {
                        if (e.dataTransfer.types.includes("application/x-fin-chip")) {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = "move";
                          setDragOverChipId(r.empresa_id);
                        }
                      }}
                      onDragLeave={() => setDragOverChipId((cur) => (cur === r.empresa_id ? null : cur))}
                      onDrop={(e) => {
                        e.preventDefault();
                        const draggedId = e.dataTransfer.getData("application/x-fin-chip");
                        setDragOverChipId(null);
                        if (!draggedId || draggedId === r.empresa_id) return;
                        const grpDestino = grupoDeEmpresa(r.empresa_id);
                        if (grpDestino) adicionarAoGrupo(grpDestino.id, draggedId);
                        else criarGrupo(r.empresa_id, draggedId);
                      }}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs transition-colors cursor-grab active:cursor-grabbing",
                        ativo
                          ? "border-blue-500 bg-blue-500/20 text-blue-800 dark:text-blue-200 ring-1 ring-blue-500/40"
                          : "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300 hover:bg-blue-500/20",
                        isDragOver && "ring-2 ring-blue-400 border-blue-400",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => ativarFiltroEmpresa(r.empresa_id)}
                        className="inline-flex items-center gap-2"
                        title="Clique para filtrar apenas esta empresa (e o grupo, se houver). Arraste para outro chip para agrupar."
                      >
                        <Loader2 className="h-3 w-3 animate-spin" />
                        <span>
                          Faturando: <strong>{r.empresa_nome}</strong>
                        </span>
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 border-current">
                          {labelStatusFinanceiro(r.status)}
                        </Badge>
                      </button>
                      {opts?.dentroDeGrupo && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removerDoGrupo(r.empresa_id);
                          }}
                          className="ml-1 rounded-full p-0.5 hover:bg-blue-500/30"
                          title="Remover do grupo"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                      {!opts?.dentroDeGrupo && (r.status === "Nota emitida" || r.status === "Aguardando validação" || r.status === "Aguardando faturamento") && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removerAcompanhamento(r.empresa_id);
                          }}
                          className="ml-1 rounded-full p-0.5 hover:bg-blue-500/30"
                          title="Parar de acompanhar"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                      </ContextMenuTrigger>
                      <ContextMenuContent className="w-64">
                        <ContextMenuItem
                          onSelect={() => agruparPorStatus(r.status)}
                          disabled={qtdMesmoStatus < 2}
                        >
                          Agrupar todos "{labelStatusFinanceiro(r.status)}" ({qtdMesmoStatus})
                        </ContextMenuItem>
                      </ContextMenuContent>
                    </ContextMenu>
                  );

                };

                const renderChipGrupo = (g: ChipGrupo) => {
                  const membros = g.empresaIds.map((id) => rowsById.get(id)).filter(Boolean) as FinanceiroRow[];
                  if (membros.length < 2) return null;
                  const statusUnicos = Array.from(new Set(membros.map((m) => m.status)));
                  const grupoLabel =
                    statusUnicos.length === 1
                      ? `Grupo ${labelStatusFinanceiro(statusUnicos[0])}`
                      : "Grupo de faturamento";
                  const expandido = grupoExpandidoId === g.id;
                  const isDragOver = dragOverChipId === g.id;

                  return (
                    <div key={g.id} className="inline-flex flex-col gap-1">
                      <div
                        onDragOver={(e) => {
                          if (e.dataTransfer.types.includes("application/x-fin-chip")) {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = "move";
                            setDragOverChipId(g.id);
                          }
                        }}
                        onDragLeave={() => setDragOverChipId((cur) => (cur === g.id ? null : cur))}
                        onDrop={(e) => {
                          e.preventDefault();
                          const draggedId = e.dataTransfer.getData("application/x-fin-chip");
                          setDragOverChipId(null);
                          if (!draggedId) return;
                          if (g.empresaIds.includes(draggedId)) return;
                          adicionarAoGrupo(g.id, draggedId);
                        }}
                        className={cn(
                          "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs transition-colors",
                          "border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-300 hover:bg-blue-500/20",
                          isDragOver && "ring-2 ring-blue-400 border-blue-500",
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => setGrupoExpandidoId((cur) => (cur === g.id ? null : g.id))}
                          className="inline-flex items-center gap-2"
                          title="Clique para ver os chips agrupados. Arraste outro chip Faturado para adicionar."
                        >
                          <Users className="h-3 w-3" />
                          <span>
                            {grupoLabel}
                          </span>

                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 border-current">
                            {membros.length}
                          </Badge>
                          <span className="text-[10px] opacity-70">{expandido ? "▴" : "▾"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            desfazerGrupo(g.id);
                          }}
                          className="ml-1 rounded-full p-0.5 hover:bg-blue-500/30"
                          title="Desfazer agrupamento"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                      {expandido && (
                        <div className="ml-2 pl-2 border-l-2 border-blue-500/30 flex flex-wrap gap-2 py-1">
                          {membros.map((r) => renderChipEmpresa(r, { dentroDeGrupo: true }))}
                        </div>
                      )}
                    </div>
                  );
                };

                const nodes: React.ReactNode[] = [];
                faturandoRows.forEach((r) => {
                  if (renderedEmpresas.has(r.empresa_id)) return;
                  const grp = grupoDeEmpresa(r.empresa_id);
                  if (grp) {
                    if (renderedGrupos.has(grp.id)) return;
                    renderedGrupos.add(grp.id);
                    const membrosVisiveis = grp.empresaIds
                      .map((id) => rowsById.get(id))
                      .filter(Boolean) as FinanceiroRow[];
                    // Grupo com menos de 2 membros visíveis (os demais já foram
                    // enviados/finalizados): não podemos esconder quem sobrou —
                    // renderiza como chip solto.
                    if (membrosVisiveis.length < 2) {
                      membrosVisiveis.forEach((m) => {
                        renderedEmpresas.add(m.empresa_id);
                        nodes.push(renderChipEmpresa(m));
                      });
                      return;
                    }
                    grp.empresaIds.forEach((id) => renderedEmpresas.add(id));
                    const node = renderChipGrupo(grp);
                    if (node) nodes.push(node);
                  } else {
                    renderedEmpresas.add(r.empresa_id);
                    nodes.push(renderChipEmpresa(r));
                  }
                });
                return nodes;
              })()}
            </div>
          )}
          <CardContent className="p-4 sm:p-5">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 min-[1800px]:grid-cols-12">
              <section
                aria-labelledby="financeiro-filtros-consulta"
                className="rounded-lg border border-border/60 bg-muted/10 p-4 min-[1800px]:col-span-4"
              >
                <h3 id="financeiro-filtros-consulta" className="text-xs font-semibold uppercase tracking-wide text-foreground/80">
                  Consulta e ordenação
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs font-medium text-muted-foreground">Buscar</Label>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                        placeholder="Empresa, CNPJ, contrato..."
                        className="h-9 rounded-lg pl-9"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="mes-ref" className="text-xs font-medium text-muted-foreground">Mês</Label>
                    <Select value={mes} onValueChange={setMes}>
                      <SelectTrigger id="mes-ref" className="h-9 w-full rounded-lg">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {getMesesOptions().map((m) => (
                          <SelectItem key={m} value={m}>{formatMesReferencia(m)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">Ordenar por</Label>
                    <Select value={ordenacao} onValueChange={setOrdenacao}>
                      <SelectTrigger className="h-9 w-full text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="envio_desc">Envio da nota (mais recente)</SelectItem>
                        <SelectItem value="envio_asc">Envio da nota (mais antigo)</SelectItem>
                        <SelectItem value="cadastro_asc">Anexado pelo Cadastro (mais antigo)</SelectItem>
                        <SelectItem value="cadastro_desc">Anexado pelo Cadastro (mais recente)</SelectItem>
                        <SelectItem value="empresa_asc">Empresa (A → Z)</SelectItem>
                        <SelectItem value="empresa_desc">Empresa (Z → A)</SelectItem>
                        <SelectItem value="vidas_desc">Nº de vidas (maior)</SelectItem>
                        <SelectItem value="vidas_asc">Nº de vidas (menor)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </section>

              <section
                aria-labelledby="financeiro-filtros-cobranca"
                className="rounded-lg border border-border/60 bg-muted/10 p-4 min-[1800px]:col-span-5"
              >
                <h3 id="financeiro-filtros-cobranca" className="text-xs font-semibold uppercase tracking-wide text-foreground/80">
                  Cobrança
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">Status</Label>
                    <MultiSelectFilter
                      options={STATUS_OPTIONS.map((s) => ({ value: s, label: labelStatusFinanceiro(s) }))}
                      selected={filtroStatus}
                      onChange={setFiltroStatus}
                      allLabel="Todos os status"
                      searchPlaceholder="Buscar status..."
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">Tipo de cobrança</Label>
                    <MultiSelectFilter
                      options={tiposUnicos.map((t) => ({ value: t, label: t }))}
                      selected={filtroTipo}
                      onChange={setFiltroTipo}
                      allLabel="Todos os tipos"
                      searchPlaceholder="Buscar tipo..."
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2 xl:col-span-1">
                    <Label className="text-xs font-medium text-muted-foreground">Emissão</Label>
                    <MultiSelectFilter
                      options={emissaoOptions}
                      selected={filtroEmissao}
                      onChange={setFiltroEmissao}
                      allLabel="Todos os dias"
                      searchPlaceholder="Buscar dia..."
                      emptyText="Nenhum dia encontrado"
                    />
                  </div>
                </div>
              </section>

              <section
                aria-labelledby="financeiro-filtros-anexos"
                className="rounded-lg border border-border/60 bg-muted/10 p-4 lg:col-span-2 min-[1800px]:col-span-3"
              >
                <h3 id="financeiro-filtros-anexos" className="text-xs font-semibold uppercase tracking-wide text-foreground/80">
                  Anexos
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">Anexado por</Label>
                    <MultiSelectFilter
                      options={anexadoPorOptions.map((u) => ({ value: u.id, label: u.nome }))}
                      selected={filtroAnexadoPor ? [filtroAnexadoPor] : []}
                      onChange={(vals) => setFiltroAnexadoPor(vals.length ? vals[vals.length - 1] : null)}
                      allLabel="Todos os usuários"
                      searchPlaceholder="Buscar usuário..."
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">Tipo de anexo</Label>
                    <MultiSelectFilter
                      options={TIPOS_ANEXO.map((t) => ({ value: t, label: t }))}
                      selected={filtroTipoAnexo ? [filtroTipoAnexo] : []}
                      onChange={(vals) => setFiltroTipoAnexo(vals.length ? vals[vals.length - 1] : null)}
                      allLabel="Todos os tipos"
                      searchPlaceholder="Buscar tipo..."
                    />
                  </div>
                </div>
              </section>
            </div>
          </CardContent>
        </Card>

        {/* Aviso discreto quando há um burst de alterações em tempo real */}
        {pendingCount > 0 && (
          <div className="flex items-center justify-between rounded-lg border border-info/40 bg-info/5 px-3 py-2 text-sm">
            <span className="text-info">
              Novas alterações financeiras disponíveis ({pendingCount}).
            </span>
            <Button size="sm" variant="outline" onClick={applyPending} className="gap-1">
              <RefreshCw className="h-3.5 w-3.5" />
              Atualizar tabela
            </Button>
          </div>
        )}

        {/* Tabela */}
        <FinanceiroTable
          rows={sortedRows}
          onEdit={handleEdit}
          onCobranca={handleCobranca}
          isLoading={isLoading || (empresaIds.length > 0 && empresasLoading)}
          expandedRowId={expandedRowId}
          onToggleExpand={handleToggleExpand}
          onReanalisar={handleReanalisar}
          onGerarHistorico={canManageFinanceiro ? handleGerarHistorico : undefined}
          onGerarHistoricoCoparticipacao={canManageFinanceiro ? handleGerarHistoricoCoparticipacao : undefined}
          onGerarHistoricoComplemento={canManageFinanceiro ? handleGerarHistoricoComplemento : undefined}
          onGerarHistoricoRetroativo={canManageFinanceiro ? handleGerarHistoricoRetroativo : undefined}
          onGerarHistoricoAporte={canManageFinanceiro ? handleGerarHistoricoAporte : undefined}
          analiseResultados={analiseResultados}
          analiseLoading={analiseLoading}
          analiseComparacoes={analiseComparacoes}
          readOnly={!canManageFinanceiro}
          onVisualizarGrupo={(grupoId) => setFiltroGrupo(grupoId)}
          
          
        />

        {/* Diálogos (somente para perfis com permissão de edição) */}
        {canManageFinanceiro && (
          <>
            <EditarMovimentacaoDialog
              open={editOpen}
              onOpenChange={setEditOpen}
              movimentacao={editing}
              empresaNome={editingNome}
            />
            <CobrancaDialog
              open={cobOpen}
              onOpenChange={setCobOpen}
              movimentacao={editing}
              empresaNome={editingNome}
            />
            <ImportPagadoresDialog
              open={importPagadoresOpen}
              onOpenChange={setImportPagadoresOpen}
            />
          </>
        )}

        <HistoricoAnalisesDialog
          open={historicoOpen}
          onOpenChange={setHistoricoOpen}
          mes={mes}
          empresasMap={empresasMap as any}
          canManage={!!canManageFinanceiro}
        />

        <EnviarOrbitDialog
          open={orbitOpen}
          onOpenChange={setOrbitOpen}
          competencia={mes}
          empresas={allRows.map((r: any) => ({
            id: r.id,
            nome: r.empresa_nome,
            contrato: r.empresa_codigo,
            responsavel: r.responsavel,
            status: r.status,
            dia_emissao: r.dia_emissao,
            tipo_cobranca: r.tipo_cobranca ?? null,
          }))}
        />

        <RegrasEmpresariaisDialog
          open={regrasEmpresariaisOpen}
          onOpenChange={setRegrasEmpresariaisOpen}
          canManage={!!canManageFinanceiro}
        />

        <RelatorioAnaliseDialog
          open={relatorioAnaliseOpen}
          onOpenChange={setRelatorioAnaliseOpen}
          mesAtual={mes}
        />


        {canManageFinanceiro && (
          <GerarHistoricoDialog
            open={historicoDialogOpen}
            onOpenChange={setHistoricoDialogOpen}
            row={historicoRow}
            resultados={selecionarResultadoHistorico(historicoRow ? (analiseResultados[historicoRow.rowKey ?? historicoRow.id] ?? analiseResultados[historicoRow.id] ?? null) : null, historicoIndice)}
            individual={historicoIndice !== undefined && ((historicoRow ? (analiseResultados[historicoRow.rowKey ?? historicoRow.id] ?? analiseResultados[historicoRow.id]) : null)?.length ?? 0) > 1}
            anexosNomes={historicoRow ? ((anexosMap[historicoRow.id] || []).map((a: any) => a.nome_arquivo).filter(Boolean) as string[]) : []}
          />
        )}

        {canManageFinanceiro && (
          <GerarHistoricoDialog
            open={historicoCopDialogOpen}
            onOpenChange={setHistoricoCopDialogOpen}
            row={historicoCopRow}
            resultados={selecionarResultadoHistorico(historicoCopRow ? (analiseResultados[historicoCopRow.rowKey ?? historicoCopRow.id] ?? analiseResultados[historicoCopRow.id] ?? null) : null, historicoCopIndice)}
            anexosNomes={historicoCopRow ? ((anexosMap[historicoCopRow.id] || []).map((a: any) => a.nome_arquivo).filter(Boolean) as string[]) : []}
            modo="coparticipacao"
          />
        )}

        {canManageFinanceiro && (
          <GerarHistoricoDialog
            open={historicoCompDialogOpen}
            onOpenChange={setHistoricoCompDialogOpen}
            row={historicoCompRow}
            resultados={selecionarResultadoHistorico(historicoCompRow ? (analiseResultados[historicoCompRow.rowKey ?? historicoCompRow.id] ?? analiseResultados[historicoCompRow.id] ?? null) : null, historicoCompIndice)}
            anexosNomes={historicoCompRow ? ((anexosMap[historicoCompRow.id] || []).map((a: any) => a.nome_arquivo).filter(Boolean) as string[]) : []}
            modo="complemento"
          />
        )}

        {canManageFinanceiro && (
          <GerarHistoricoDialog
            open={historicoAporteDialogOpen}
            onOpenChange={setHistoricoAporteDialogOpen}
            row={historicoAporteRow}
            resultados={historicoAporteRow ? (analiseResultados[historicoAporteRow.rowKey ?? historicoAporteRow.id] ?? analiseResultados[historicoAporteRow.id] ?? null) : null}
            anexosNomes={historicoAporteRow ? ((anexosMap[historicoAporteRow.id] || []).map((a: any) => a.nome_arquivo).filter(Boolean) as string[]) : []}
            modo="aporte"
          />
        )}

        {canManageFinanceiro && (
          <GerarHistoricoDialog
            open={historicoRetroDialogOpen}
            onOpenChange={setHistoricoRetroDialogOpen}
            row={historicoRetroRow}
            resultados={selecionarResultadoHistorico(historicoRetroRow ? (analiseResultados[historicoRetroRow.rowKey ?? historicoRetroRow.id] ?? analiseResultados[historicoRetroRow.id] ?? null) : null, historicoRetroIndice)}
            anexosNomes={historicoRetroRow ? ((anexosMap[historicoRetroRow.id] || []).map((a: any) => a.nome_arquivo).filter(Boolean) as string[]) : []}
            modo="retroativo"
          />
        )}
      </div>
    </>
  );
}
