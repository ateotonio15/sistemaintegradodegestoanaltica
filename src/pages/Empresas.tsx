import { useState, useRef, useMemo, useEffect, useCallback } from "react";
import { CORRETORAS_CATALOGO, rotuloCorretora, type CorretoraCatalogo } from "@/lib/corretoras-catalogo";
import { NovaCorretoraDialog } from "@/components/empresas/NovaCorretoraDialog";
import { PrimeiraMensalidadeConsulta } from "@/components/empresas/PrimeiraMensalidadeConsulta";
import { useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { gerarPrimeiraMensalidade } from "@/lib/primeira-mensalidade";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DecimalInput } from "@/components/ui/decimal-input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarraRolagemHorizontal } from "@/components/BarraRolagemHorizontal";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { Plus, Pencil, Trash2, Search, Upload, Building2, Ban, Wallet, FileSpreadsheet, FileText, Users, Calendar as CalendarIcon, Mail, Phone, User, Clock, MoreHorizontal, RefreshCw, ChevronDown, Check } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { PERIODOS, isPrioridadeAlertaIntenso, periodoDaDataCorte } from "@/lib/movimentacao-utils";
import { TIPOS_FINANCEIRO } from "@/lib/financeiro-utils";
import { formatDateBR, formatDay, calcularPeriodoCobranca, formatPeriodoCobranca } from "@/lib/date-utils";
import { FAIXAS_ETARIAS, labelFaixa, formatCentavosBRL } from "@/lib/reajuste-utils";
import { ordenarFaixasEtarias, type FaixaEtariaValor } from "@/lib/faixas-apresentacao";
import { Switch } from "@/components/ui/switch";
import { SuspensaoDialog } from "@/components/empresas/SuspensaoDialog";
import { ValoresFaixaEtariaDialog } from "@/components/empresas/ValoresFaixaEtariaDialog";
import { ImportarValoresIniciaisDialog } from "@/components/empresas/ImportarValoresIniciaisDialog";
import { AtualizarValoresOperadoraDialog } from "@/components/empresas/AtualizarValoresOperadoraDialog";
import { RecalcularVidasDialog } from "@/components/empresas/RecalcularVidasDialog";
import ExcelJS from "exceljs";
import { parseAnexo1 } from "@/lib/anexo1-parser";
import { Loader2, FileUp } from "lucide-react";

import { cn } from "@/lib/utils";
import { IsoDatePicker } from "@/components/ui/iso-date-picker";
import { GrupoFinanceiroSection } from "@/components/empresas/GrupoFinanceiroSection";
import { EmpresaAnexosImplantacao } from "@/components/empresas/EmpresaAnexosImplantacao";
import { EmpresaRelatoriosAtualizados } from "@/components/empresas/EmpresaRelatoriosAtualizados";
import { EmpresaBeneficiariosAcomodacao } from "@/components/empresas/EmpresaBeneficiariosAcomodacao";
import { PrioridadeBadge } from "@/components/prioridade/PrioridadeBadge";
import { PrioridadeDialog } from "@/components/prioridade/PrioridadeDialog";
import { PrioridadeInfoCard } from "@/components/prioridade/PrioridadeInfoCard";
import { PrioridadeHistoricoDialog } from "@/components/prioridade/PrioridadeHistoricoDialog";
import { usePrioridadeMaxima } from "@/hooks/usePrioridadeMaxima";
import { Star, History as HistoryIcon, Lock, Unlock, Eye } from "lucide-react";
import { HistoricoContratoSheet } from "@/components/empresas/HistoricoContratoSheet";
import { useGrupoFinanceiro } from "@/hooks/useGrupoFinanceiro";
import { ResponsavelLockDialog } from "@/components/empresas/ResponsavelLockDialog";
import { EmpresaEnderecosFields, EmpresaEnderecosConsulta } from "@/components/empresas/EmpresaEnderecosFields";
import { carregarEnderecos, prepararEnderecos } from "@/lib/empresa-enderecos";
import { ProdutosContratoFields } from "@/components/empresas/ProdutosContratoFields";
import { temProdutoContratado, vinculosDaOperadora, type ProdutoPlano } from "@/lib/empresa-produtos";
import { CLASSIFICACAO_OPTIONS as CLASSIFICACAO_OPCOES, SEM_CLASSIFICACAO, normalizarClassificacao } from "@/lib/empresa-classificacao";
import { ConsultarCnpj, SeloSituacaoCnpj, SituacaoCnpjLista } from "@/components/empresas/ConsultarCnpj";
import { divergenciaCnpj, SituacaoCnpjRegistro } from "@/lib/consulta-cnpj";
import { DadosCnpj, camposFormularioCnpj, enderecosComDadosCnpj } from "@/lib/consulta-cnpj";
import { nomeExecutivaResponsavel, nomeResponsavelContrato, preencherResponsavelNovaEmpresa } from "@/lib/empresa-responsaveis";
import { DIAS_VENCIMENTO_TABELA, movimentacaoPorVencimento } from "@/lib/empresa-vencimento-corte";

type Empresa = Tables<"empresas">;

const GRUPO_CONTRATO_OPTIONS = [
  "Compulsória - Sem Dependentes",
  "Adesão - Titular / Dependente",
  "Compulsória - Titular / Adesão - Dependente",
  "Compulsória - Todos",
];

const CLASSIFICACAO_OPTIONS = [...CLASSIFICACAO_OPCOES];

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  const display = value === null || value === undefined || value === "" ? "—" : value;
  const isEmpty = display === "—";
  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">{label}</dt>
      <dd className={cn("text-sm mt-0.5 break-words", isEmpty ? "text-muted-foreground/60" : "font-medium")}>{display}</dd>
    </div>
  );
}

// Apresentação somente leitura: contrato por faixa mostra a primeira faixa no
// campo e abre as demais, em ordem, ao clicar em "Ver faixas".
function FaixaValorDetail({
  label,
  porFaixa,
  faixas,
  valorAlternativo,
}: {
  label: string;
  porFaixa: boolean;
  faixas: FaixaEtariaValor[] | null | undefined;
  valorAlternativo?: React.ReactNode;
}) {
  const [aberto, setAberto] = useState(false);
  const todas = porFaixa ? ordenarFaixasEtarias(faixas) : [];
  const primeira = todas[0] ?? null;

  if (!primeira) return <DetailRow label={label} value={valorAlternativo ?? null} />;

  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">{label}</dt>
      <dd className="text-sm mt-0.5 font-medium tabular-nums">{formatCentavosBRL(primeira.centavos ?? 0)}</dd>
      <p className="text-[11px] text-muted-foreground mt-0.5">
        1ª faixa · {labelFaixa(primeira.ini, primeira.fim ?? 999)}
      </p>
      {todas.length > 1 && (
        <button
          type="button"
          onClick={() => setAberto((v) => !v)}
          aria-expanded={aberto}
          className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
        >
          <ChevronDown className={cn("h-3 w-3 transition-transform", aberto && "rotate-180")} />
          {aberto ? "Ocultar faixas" : `Ver as ${todas.length} faixas`}
        </button>
      )}
      {aberto && (
        <ol className="mt-1.5 space-y-1 border-l-2 border-primary/30 pl-2.5">
          {todas.map((f, i) => (
            <li key={`${f.ini}-${f.fim ?? 999}`} className="flex items-baseline justify-between gap-2 text-xs">
              <span className="text-muted-foreground">
                {i + 1}. {labelFaixa(f.ini, f.fim ?? 999)}
              </span>
              <span className="font-medium tabular-nums">{formatCentavosBRL(f.centavos ?? 0)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

const emptyForm: TablesInsert<"empresas"> & { responsavel_user_id?: string | null; executiva_user_id?: string | null } = {
  nome: "",
  razao_social: "",
  nome_fantasia: "",
  cnpj: "",
  codigo_contrato: "",
  plano: "",
  classificacao: "",
  produto_enfermaria_codigo: null,
  produto_apartamento_codigo: null,
  produto_nao_definido_codigo: null,
  responsavel_contrato: "",
  operadora_plano: "",
  data_corte: null,
  dia_movimentacao: null,
  tipo_movimentacao: "Fechada",
  periodo_movimentacao: null,
  email_empresa: "",
  status_empresa: "Ativa",
  observacoes: "",
  responsavel_user_id: null,
  executiva_user_id: null,
  telefone_empresa: "",
  contato_empresa: "",
  endereco: "",
  vidas: 0,
  tipo_contrato: "EMPRESARIAL",
  exige_po_pc: false,
  aguarda_faturamento_excel: false,
  envio_boleto_com_nota: false,
  tem_coparticipacao: false,
  nao_reajustado: false,
  isento_reajuste: false,
  email_financeiro_cliente: "",
  observacao_padrao_financeiro: "",
  tipo_financeiro: "",
  valor_enfermaria_centavos: null,
  valor_apartamento_centavos: null,
  faixas_etarias: null,
  periodo_especifico_cobranca: false,
  periodo_cobranca_inicio: null,
  contrato_via_portal: false,
  vencimento_competencia: "atual",


} as any;

export default function Empresas() {
  const [search, setSearch] = useState("");
  const [showInativas, setShowInativas] = useState(false);
  const [respFilter, setRespFilter] = useState<string>("all");
  const [corretoraFilter, setCorretoraFilter] = useState<string>("all");
  const [corretoraBuscaAberta, setCorretoraBuscaAberta] = useState(false);
  const [executivaFilter, setExecutivaFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [detailEmpresa, setDetailEmpresa] = useState<Empresa | null>(null);
  const [rescisaoDate, setRescisaoDate] = useState("");
  const [showRescisaoInput, setShowRescisaoInput] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [naoReajGrupo, setNaoReajGrupo] = useState(false);
  const [confirmGrupoNaoReaj, setConfirmGrupoNaoReaj] = useState<boolean | null>(null);
  const { data: grupoEdit } = useGrupoFinanceiro(editingId);
  
  const [draftEmpresaId, setDraftEmpresaId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const { data: produtos = [], isLoading: produtosLoading, isError: produtosError } = useQuery({
    queryKey: ["catalogo-produtos-planos"],
    queryFn: async () => {
      const { data, error } = await supabase.from("produtos_planos").select("*").order("codigo_produto");
      if (error) throw error;
      return (data ?? []) as ProdutoPlano[];
    },
  });
  // Situação do CNPJ vinda da consulta pública — apenas informativa, nunca grava.
  const [situacaoConsultaCnpj, setSituacaoConsultaCnpj] = useState("");
  const registrarSituacaoCnpj = useCallback((dados: DadosCnpj | null) => setSituacaoConsultaCnpj(dados?.situacao ?? ""), []);
  const [filtroDivergenciaCnpj, setFiltroDivergenciaCnpj] = useState(false);
  const [enderecos, setEnderecos] = useState(() => carregarEnderecos("", null));
  const [dataImplantacao, setDataImplantacao] = useState("");
  const [dataVencimentoFatura, setDataVencimentoFatura] = useState<number | "">("");
  const [vencimentoOutro, setVencimentoOutro] = useState(false);
  const alterarVencimentoFatura = (dia: number | "") => {
    setVencimentoOutro(dia !== "" && !DIAS_VENCIMENTO_TABELA.some((valor) => valor === dia));
    setDataVencimentoFatura(dia);
    setForm((prev) => ({
      ...prev,
      ...movimentacaoPorVencimento(dia, prev.tipo_movimentacao, prev.tipo_contrato),
    }));
  };
  const [dataEmissaoFatura, setDataEmissaoFatura] = useState<number | "">("");
  const [suspensaoEmpresa, setSuspensaoEmpresa] = useState<Empresa | null>(null);
  const [valoresEmpresa, setValoresEmpresa] = useState<Empresa | null>(null);
  const [importValoresOpen, setImportValoresOpen] = useState(false);
  const [recalcVidasOpen, setRecalcVidasOpen] = useState(false);
  const [atualizarValoresOpen, setAtualizarValoresOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const anexoInputRef = useRef<HTMLInputElement>(null);
  const caixaTabela = useRef<HTMLDivElement>(null);
  const [importingAnexo, setImportingAnexo] = useState(false);
  const [loadingRevisao, setLoadingRevisao] = useState(false);
  const [gerandoMov, setGerandoMov] = useState(false);
  const [gerandoPrimeira, setGerandoPrimeira] = useState(false);
  const [consultaPrimeiraEmpresa, setConsultaPrimeiraEmpresa] = useState<string | null>(null);
  const [respLockOpen, setRespLockOpen] = useState(false);
  const [respUnlocked, setRespUnlocked] = useState(false);
  const [currentUsername, setCurrentUsername] = useState<string | null>(null);

  useEffect(() => {
    supabase.rpc("get_my_username" as any).then(({ data }) => {
      if (typeof data === "string") setCurrentUsername(data);
    });
  }, []);

  const handleGerarMovimentacoes = async () => {
    if (!(isAdmin || isFinanceiro) || gerandoMov) return;
    if (!confirm("Gerar as movimentações dos novos contratos (recém implantados cuja primeira competência já chegou)?")) return;
    setGerandoMov(true);
    try {
      const { data, error } = await supabase.rpc("ativar_contratos_pendentes" as any);
      if (error) throw error;
      const qtd = typeof data === "number" ? data : 0;
      toast({
        title: qtd > 0 ? "Movimentações geradas" : "Nada a gerar",
        description: qtd > 0
          ? `${qtd} contrato(s) ativados e com movimentação gerada.`
          : "Nenhum contrato novo elegível no momento.",
      });
      queryClient.invalidateQueries({ queryKey: ["empresas"] });
      queryClient.invalidateQueries({ queryKey: ["financeiro-empresas"] });
      queryClient.invalidateQueries({ queryKey: ["financeiro"] });
      queryClient.invalidateQueries({ queryKey: ["movimentacoes"] });
      queryClient.invalidateQueries({ queryKey: ["contratos-recem-implantados"] });
    } catch (e: any) {
      toast({ title: "Erro ao gerar movimentações", description: e?.message, variant: "destructive" });
    } finally {
      setGerandoMov(false);
    }
  };

  const handleGerarPrimeiraMensalidade = async () => {
    if (gerandoPrimeira) return;
    if (!confirm("Gerar a Primeira Mensalidade (Financeiro) e a primeira movimentação do mês dos contratos implantados nesta competência?")) return;
    setGerandoPrimeira(true);
    try {
      const res = await gerarPrimeiraMensalidade();
      toast({
        title:
          res.movimentacoes + res.primeirasMensalidades > 0
            ? "Primeira Mensalidade gerada"
            : "Nada a gerar",
        description:
          res.empresas === 0
            ? "Nenhum contrato implantado nesta competência."
            : `${res.empresas} contrato(s) novo(s): ${res.primeirasMensalidades} primeira(s) mensalidade(s) e ${res.movimentacoes} movimentação(ões) criadas.`,
      });
      queryClient.invalidateQueries({ queryKey: ["empresas"] });
      queryClient.invalidateQueries({ queryKey: ["financeiro-empresas"] });
      queryClient.invalidateQueries({ queryKey: ["financeiro"] });
      queryClient.invalidateQueries({ queryKey: ["movimentacoes"] });
      queryClient.invalidateQueries({ queryKey: ["financeiro"] });
      queryClient.invalidateQueries({ queryKey: ["contratos-recem-implantados"] });
    } catch (e: any) {
      toast({ title: "Erro ao gerar Primeira Mensalidade", description: e?.message, variant: "destructive" });
    } finally {
      setGerandoPrimeira(false);
    }
  };

  const handleRevisarEmpresas = async () => {
    if (loadingRevisao) return;
    if (!confirm("Deseja revisar todas as empresas e movimentações? Isso corrige inconsistências e remove movimentações duplicadas (mesma empresa + mês + período).")) return;
    setLoadingRevisao(true);
    try {
      const { data: empresas, error } = await supabase.from("empresas").select("*");
      if (error) throw error;

      let errosEmp = 0;
      let corrigidosEmp = 0;
      const empresaMap = new Map<string, Tables<"empresas">>();

      for (const emp of empresas) {
        empresaMap.set(emp.id, emp);
        const updateData: Record<string, any> = {};
        if (!emp.nome) { errosEmp++; continue; }
        if (!emp.status_empresa) { updateData.status_empresa = "Ativa"; corrigidosEmp++; }
        if (!emp.tipo_movimentacao) { updateData.tipo_movimentacao = "Fechada"; corrigidosEmp++; }
        if (!emp.periodo_movimentacao && emp.tipo_movimentacao !== "Diária") { updateData.periodo_movimentacao = "01-05"; corrigidosEmp++; }
        if (!emp.data_implantacao) { const n = new Date(); updateData.data_implantacao = `${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}-${String(n.getDate()).padStart(2,"0")}`; corrigidosEmp++; }
        if (!emp.prazo) { updateData.prazo = "Sem prazo definido"; corrigidosEmp++; }
        if (!emp.grupo_contrato) { updateData.grupo_contrato = "Não informado"; corrigidosEmp++; }

        if (Object.keys(updateData).length > 0) {
          const { error: updateError } = await supabase.from("empresas").update(updateData as any).eq("id", emp.id);
          if (updateError) { console.error("Erro ao atualizar empresa:", emp.nome, updateError); errosEmp++; }
          else { Object.assign(emp, updateData); empresaMap.set(emp.id, emp); }
        }
      }

      const { data: allMovs, error: movError } = await supabase
        .from("movimentacoes")
        .select("id, empresa_id, periodo, tipo_movimentacao, responsavel_movimentacao, mes_referencia, data_envio_empresa, data_retorno_empresa, data_envio_financeiro, observacoes, created_at")
        .order("created_at", { ascending: true });
      if (movError) throw movError;

      let corrigidosMov = 0;
      let errosMov = 0;
      let duplicadasRemovidas = 0;

      const grupos = new Map<string, typeof allMovs>();
      for (const m of allMovs) {
        const k = `${m.empresa_id}|${m.mes_referencia}|${m.periodo}`;
        const arr = grupos.get(k) ?? [];
        arr.push(m);
        grupos.set(k, arr);
      }

      const idsParaApagar: string[] = [];
      for (const [, arr] of grupos) {
        if (arr.length < 2) continue;
        const score = (m: any) =>
          (m.data_envio_empresa ? 1 : 0) +
          (m.data_retorno_empresa ? 1 : 0) +
          (m.data_envio_financeiro ? 1 : 0) +
          (m.observacoes ? 1 : 0) +
          (m.responsavel_movimentacao ? 1 : 0);
        arr.sort((a, b) => {
          const d = score(b) - score(a);
          if (d !== 0) return d;
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        });
        for (let i = 1; i < arr.length; i++) idsParaApagar.push(arr[i].id);
      }

      if (idsParaApagar.length > 0) {
        for (let i = 0; i < idsParaApagar.length; i += 100) {
          const slice = idsParaApagar.slice(i, i + 100);
          const { error: delErr } = await supabase.from("movimentacoes").delete().in("id", slice);
          if (delErr) { console.error("Erro ao remover duplicatas:", delErr); errosMov += slice.length; }
          else { duplicadasRemovidas += slice.length; }
        }
      }

      const apagadosSet = new Set(idsParaApagar);
      for (const mov of allMovs) {
        if (apagadosSet.has(mov.id)) continue;
        const emp = empresaMap.get(mov.empresa_id);
        if (!emp) continue;
        const updateMov: Record<string, any> = {};
        let periodoCorreto: string;
        if (emp.tipo_movimentacao === "Diária" && emp.data_corte) periodoCorreto = periodoDaDataCorte(emp.data_corte);
        else if (emp.periodo_movimentacao) periodoCorreto = emp.periodo_movimentacao;
        else periodoCorreto = "01-05";
        if (mov.periodo !== periodoCorreto) updateMov.periodo = periodoCorreto;
        const tipoCorreto = emp.tipo_movimentacao || "Fechada";
        if (mov.tipo_movimentacao !== tipoCorreto) updateMov.tipo_movimentacao = tipoCorreto;
        if (!mov.responsavel_movimentacao && emp.responsavel_contrato) updateMov.responsavel_movimentacao = emp.responsavel_contrato;
        if (Object.keys(updateMov).length > 0) {
          const { error: updErr } = await supabase.from("movimentacoes").update(updateMov as any).eq("id", mov.id);
          if (updErr) { console.error("Erro ao atualizar mov:", mov.id, updErr); errosMov++; }
          else { corrigidosMov++; }
        }
      }

      const totalErros = errosEmp + errosMov;
      toast({
        title: "Revisão concluída!",
        description: `Empresas: ${corrigidosEmp} corrigidas | Movimentações: ${corrigidosMov} corrigidas, ${duplicadasRemovidas} duplicada(s) removida(s) | ${totalErros} erro(s)`,
      });
      queryClient.invalidateQueries({ queryKey: ["empresas-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["empresas"] });
      queryClient.invalidateQueries({ queryKey: ["financeiro-empresas"] });
      queryClient.invalidateQueries({ queryKey: ["movimentacoes-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["movimentacoes"] });
    } catch (err: any) {
      console.error(err);
      toast({ title: "Erro na revisão", description: err?.message, variant: "destructive" });
    } finally {
      setLoadingRevisao(false);
    }
  };

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { isAdmin, role, isViewOnly, isExecutivo, isFinanceiro, isEnfermeira, user } = useAuth();
  const isComumLike = role === "comum" || role === "administradoras";
  const canEdit = !isViewOnly && (isAdmin || isComumLike || isExecutivo || isFinanceiro || isEnfermeira);
  const canFullEdit = isAdmin || isComumLike;
  const isComum = isComumLike;
  const { data: corretorasCadastradas = [], isError: corretorasErro } = useQuery({
    queryKey: ["catalogo-corretoras"],
    enabled: !!user,
    queryFn: async () => {
      const todas: CorretoraCatalogo[] = [];
      let ultimo = 0;
      while (true) {
        const { data, error } = await supabase.from("catalogo_corretoras").select("codigo,nome").gt("codigo", ultimo).order("codigo").limit(500);
        if (error) throw error;
        if (!data?.length) break;
        todas.push(...data);
        ultimo = data[data.length - 1].codigo;
      }
      return todas;
    },
  });
  const catalogoCorretoras = useMemo(() => {
    const porCodigo = new Map(CORRETORAS_CATALOGO.map((c) => [c.codigo, c]));
    corretorasCadastradas.forEach((c) => porCodigo.set(c.codigo, c));
    return [...porCodigo.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  }, [corretorasCadastradas]);
  const { canManage: canManagePrioridade } = usePrioridadeMaxima();
  const [prioridadeDialog, setPrioridadeDialog] = useState<{ open: boolean; empresa: Empresa | null; mode: "marcar" | "remover" }>({ open: false, empresa: null, mode: "marcar" });
  const [historicoPrioridade, setHistoricoPrioridade] = useState<Empresa | null>(null);
  const [historicoContrato, setHistoricoContrato] = useState<Empresa | null>(null);
  const [deleteEmpresa, setDeleteEmpresa] = useState<Empresa | null>(null);
  const [filtroSuspensao, setFiltroSuspensao] = useState<"todos" | "ativos" | "suspensos">("todos");
  const [filtroPrioridade, setFiltroPrioridade] = useState<"todas" | "somente" | "ativas" | "concluidas">("todas");

  const { data: usuarios = [] } = useQuery({
    queryKey: ["profiles-list"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("user_id, display_name, username").order("display_name");
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });


  const { data: userRolesList = [] } = useQuery({
    queryKey: ["user-roles-list"],
    queryFn: async () => {
      const { data, error } = await supabase.from("user_roles").select("user_id, role");
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const executivoUsers = usuarios
    .filter((u) => userRolesList.some((r) => r.user_id === u.user_id && (r.role === "executivo" || r.role === "executivo_externo")))
    .sort((a, b) => (a.display_name || a.username || "").localeCompare(b.display_name || b.username || "", "pt-BR"));
  const { data: comunUsers = [], isLoading: cadastroLoading, isError: cadastroError } = useQuery({
    queryKey: ["responsaveis-cadastro-internos", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("listar_responsaveis_cadastro");
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!user && canFullEdit,
  });

  useEffect(() => {
    if (!dialogOpen || editingId) return;
    setForm((prev) => preencherResponsavelNovaEmpresa(prev, { userId: user?.id ?? null, role, editingId }, comunUsers));
  }, [dialogOpen, editingId, user?.id, role, comunUsers]);

  const { data: empresas = [], isLoading } = useQuery({
    queryKey: ["empresas"],
    queryFn: async () => {
      const { data, error } = await supabase.from("empresas").select("*").order("nome");
      if (error) throw error;
      return data as Empresa[];
    },
    enabled: !!user,
  });

  // Mapa empresa_id -> dia_emissao mais recente vindo da aba Financeiro
  const { data: diaEmissaoMap = {} } = useQuery({
    queryKey: ["empresas-dia-emissao-financeiro"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("financeiro_movimentacoes")
        .select("empresa_id, dia_emissao, mes_referencia")
        .not("dia_emissao", "is", null)
        .order("mes_referencia", { ascending: false });
      if (error) throw error;
      const map: Record<string, number> = {};
      for (const row of (data ?? []) as Array<{ empresa_id: string; dia_emissao: number | null }>) {
        if (row.empresa_id && row.dia_emissao != null && map[row.empresa_id] == null) {
          map[row.empresa_id] = row.dia_emissao;
        }
      }
      return map;
    },
    enabled: !!user,
  });

  useEffect(() => {
    const channel = supabase
      .channel("empresas-vidas-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "empresas" }, () => {
        queryClient.invalidateQueries({ queryKey: ["empresas"] });
        queryClient.invalidateQueries({ queryKey: ["financeiro-empresas"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [queryClient]);

  const upsert = useMutation({
    mutationFn: async (values: typeof emptyForm) => {
      if ((isExecutivo || isEnfermeira) && editingId) {
        const restrictedPayload: any = {
          contato_empresa: values.contato_empresa,
          telefone_empresa: values.telefone_empresa,
          email_empresa: values.email_empresa,
          endereco: (values as any).endereco,
          ...prepararEnderecos(enderecos),
        };
        if (isExecutivo) {
          restrictedPayload.executiva_user_id = (values as any).executiva_user_id;
        }
        const { error } = await supabase.from("empresas").update(restrictedPayload).eq("id", editingId);
        if (error) throw error;
        return;
      }
      if (!temProdutoContratado(values)) {
        throw new Error("Informe o plano contratado.");
      }
      // Validação: anexo obrigatório APENAS quando a Data de Implantação for hoje ou futura
      const implFutura = (() => {
        if (!dataImplantacao) return false;
        const [y, m, d] = String(dataImplantacao).split("-").map(Number);
        if (!y || !m || !d) return false;
        const impl = new Date(y, m - 1, d);
        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);
        return impl.getTime() >= hoje.getTime();
      })();
      if (!editingId && draftEmpresaId && implFutura) {
        const { count } = await supabase
          .from("implantacao_anexos" as any)
          .select("id", { count: "exact", head: true })
          .eq("empresa_id", draftEmpresaId);
        if (!count || count === 0) {
          throw new Error("Anexe pelo menos 1 arquivo da implantação antes de salvar.");
        }
      }


      const payload: any = { ...values, ...prepararEnderecos(enderecos) };

      if (payload.tipo_contrato === "ADMINISTRADORA") {
        payload.tipo_movimentacao = "Diária";
        payload.periodo_movimentacao = null;
        payload.executiva_user_id = null;
        payload.email_empresa = null;
        payload.telefone_empresa = null;
        payload.contato_empresa = null;
        payload.prazo = null;
        payload.grupo_contrato = null;
        payload.responsavel_contrato = "Márcia Cristina";
        payload.responsavel_user_id = null;
      } else if (payload.tipo_movimentacao === "Diária") {
        payload.periodo_movimentacao = null;
      }
      if (dataImplantacao) payload.data_implantacao = dataImplantacao;
      if (dataVencimentoFatura) payload.data_vencimento_fatura = dataVencimentoFatura;
      if (dataEmissaoFatura) payload.data_emissao_fatura = dataEmissaoFatura;
      // Período específico de cobrança: limpa a data quando flag desativada
      if (!payload.periodo_especifico_cobranca) {
        payload.periodo_cobranca_inicio = null;
      }
      if (payload.responsavel_user_id) {
        const selectedUser = comunUsers.find((u) => u.user_id === payload.responsavel_user_id)
          || usuarios.find((u) => u.user_id === payload.responsavel_user_id);
        payload.responsavel_contrato = selectedUser?.display_name || payload.responsavel_contrato;
      }
      if (typeof payload.tipo_financeiro === "string" && payload.tipo_financeiro.trim() === "") {
        payload.tipo_financeiro = null;
      }
      payload.classificacao = normalizarClassificacao(payload.classificacao);
      if (payload.valor_enfermaria_centavos === "" || payload.valor_enfermaria_centavos === undefined) {
        payload.valor_enfermaria_centavos = null;
      }
      if (payload.valor_apartamento_centavos === "" || payload.valor_apartamento_centavos === undefined) {
        payload.valor_apartamento_centavos = null;
      }
      if (payload.tipo_contrato === "ADMINISTRADORA") {
        payload.valor_enfermaria_centavos = null;
        payload.valor_apartamento_centavos = null;
        payload.faixas_etarias = null;
      }
      if (!payload.contrato_faixa_etaria) {
        payload.faixas_etarias = null;
      } else if (payload.faixas_etarias && typeof payload.faixas_etarias === "object") {
        // mantém somente faixas com algum valor preenchido
        const fe = payload.faixas_etarias as any;
        const cleanList = (arr: any[]) =>
          (Array.isArray(arr) ? arr : [])
            .filter((f) => f && (f.centavos ?? 0) > 0)
            .map((f) => ({ ini: f.ini, fim: f.fim, centavos: f.centavos }));
        payload.faixas_etarias = {
          enfermaria: cleanList(fe.enfermaria ?? []),
          apartamento: cleanList(fe.apartamento ?? []),
        };
      }
      if (editingId) {
        const { error } = await supabase.from("empresas").update(payload).eq("id", editingId);
        if (error) throw error;
        if (naoReajGrupo && grupoEdit?.grupo) {
          const outros = grupoEdit.contratos.map((c) => c.empresa_id).filter((id) => id !== editingId);
          if (outros.length) {
            const { error: gErr } = await supabase
              .from("empresas")
              .update({ nao_reajustado: !!(values as any).nao_reajustado } as any)
              .in("id", outros);
            if (gErr) throw gErr;
          }
          setNaoReajGrupo(false);
        }
        return { id: editingId, isNew: false };
      } else {
        const insertPayload: any = { ...payload, status_implantacao: "aguardando_primeiro_fechamento" };
        if (draftEmpresaId) insertPayload.id = draftEmpresaId;
        const { data: inserted, error } = await supabase
          .from("empresas")
          .insert(insertPayload)
          .select("id")
          .single();
        if (error) throw error;
        const newId = inserted!.id as string;
        try {
          const { data: comp } = await supabase.rpc("calcular_primeira_competencia" as any, { p_empresa_id: newId });
          if (comp) {
            await supabase.from("empresas").update({ primeira_competencia_financeira: comp } as any).eq("id", newId);
            const nowComp = new Date().toISOString().slice(0, 7);
            if ((comp as string) <= nowComp) {
              await supabase.from("empresas").update({ status_implantacao: "ativo" } as any).eq("id", newId);
            }
          }
        } catch (err) {
          console.warn("Falha ao calcular primeira competência", err);
        }
        return { id: newId, isNew: true };
      }
    },
    onSuccess: (result: any) => {
      queryClient.invalidateQueries({ queryKey: ["empresas"] });
      queryClient.invalidateQueries({ queryKey: ["financeiro-empresas"] });
      queryClient.invalidateQueries({ queryKey: ["empresas-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["movimentacoes-dashboard"] });
      setDialogOpen(false);
      resetForm();
      toast({
        title: result?.isNew ? "Empresa cadastrada!" : "Empresa atualizada!",
      });
    },
    onError: (e: any) =>
      toast({
        title: e?.message || "Erro ao salvar empresa",
        variant: "destructive",
      }),
  });


  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, newStatus, dataRescisao }: { id: string; newStatus: string; dataRescisao: string | null }) => {
      const { error } = await supabase.from("empresas").update({
        status_empresa: newStatus,
        data_rescisao: dataRescisao,
      } as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["empresas"] });
      queryClient.invalidateQueries({ queryKey: ["financeiro-empresas"] });
      queryClient.invalidateQueries({ queryKey: ["empresas-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["movimentacoes-dashboard"] });
      toast({ title: "Status da empresa atualizado!" });
      setDetailEmpresa(null);
    },
    onError: () => toast({ title: "Erro ao atualizar status", variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("empresas").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["empresas"] });
      queryClient.invalidateQueries({ queryKey: ["financeiro-empresas"] });
      queryClient.invalidateQueries({ queryKey: ["empresas-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["movimentacoes-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["contratos-recem-implantados"] });
      queryClient.invalidateQueries({ queryKey: ["recem-implantados-anexos"] });
      toast({ title: "Empresa excluída!" });
    },
    onError: (e: any) =>
      toast({ title: "Erro ao excluir", description: e?.message, variant: "destructive" }),
  });

  const importMutation = useMutation({
    mutationFn: async (rows: TablesInsert<"empresas">[]) => {
      const { error } = await supabase.from("empresas").insert(rows);
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["empresas"] });
      queryClient.invalidateQueries({ queryKey: ["financeiro-empresas"] });
      queryClient.invalidateQueries({ queryKey: ["empresas-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["movimentacoes-dashboard"] });
      toast({ title: `${vars.length} empresa(s) importada(s) com sucesso!` });
    },
    onError: () => toast({ title: "Erro ao importar empresas", variant: "destructive" }),
  });

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const buffer = evt.target?.result as ArrayBuffer;
        const wb = new ExcelJS.Workbook();
        await wb.xlsx.load(buffer);
        const ws = wb.worksheets[0];
        if (!ws) throw new Error("Planilha vazia");
        // Read header row
        const headerRow = ws.getRow(1);
        const headers: string[] = [];
        headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
          headers[colNumber] = String(cell.value ?? "").trim();
        });
        const jsonData: Record<string, any>[] = [];
        ws.eachRow({ includeEmpty: false }, (row, rowNumber) => {
          if (rowNumber === 1) return;
          const obj: Record<string, any> = {};
          row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
            const key = headers[colNumber];
            if (key) obj[key] = cell.value;
          });
          jsonData.push(obj);
        });
        const rows: TablesInsert<"empresas">[] = jsonData.map((row) => ({
          nome: String(row["NOME_EMPRESA"] || row["nome"] || row["Nome"] || ""),
          codigo_contrato: String(row["CODIGO_CONTRATO"] || row["codigo_contrato"] || row["Código do Contrato"] || ""),
          responsavel_contrato: String(row["RESPONSAVEL_CONTRATO"] || row["responsavel_contrato"] || row["Responsável"] || ""),
        })).filter((r) => r.nome);
        if (rows.length === 0) {
          toast({ title: "Nenhuma empresa encontrada na planilha", variant: "destructive" });
          return;
        }
        importMutation.mutate(rows);
      } catch {
        toast({ title: "Erro ao ler arquivo", variant: "destructive" });
      }
    };
    reader.readAsArrayBuffer(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const aplicarDadosCnpj = (dados: DadosCnpj) => {
    if (!canEdit) return;
    setForm(prev => ({ ...prev, ...camposFormularioCnpj(dados, !isExecutivo && !isEnfermeira) }));
    setEnderecos(prev => enderecosComDadosCnpj(prev, dados));
  };

  const resetForm = () => {
    setNaoReajGrupo(false);
    setEnderecos(carregarEnderecos("", null));
    setForm(emptyForm);
    setSituacaoConsultaCnpj("");
    setEditingId(null);
    setDraftEmpresaId(null);
    setDataImplantacao("");
    setDataVencimentoFatura("");
    setVencimentoOutro(false);
    setDataEmissaoFatura("");
    setRespUnlocked(false);
  };

  const openEdit = (e: Empresa) => {
    setNaoReajGrupo(false);
    setEnderecos(carregarEnderecos(e.endereco, e.enderecos));
    setEditingId(e.id);
    setForm({
      nome: e.nome,
      razao_social: (e as any).razao_social ?? "",
      nome_fantasia: (e as any).nome_fantasia ?? "",
      cnpj: e.cnpj ?? "",
      codigo_contrato: e.codigo_contrato ?? "",
      plano: (e as any).plano ?? "",
      classificacao: (e as any).classificacao ?? "",
      produto_enfermaria_codigo: e.produto_enfermaria_codigo,
      produto_apartamento_codigo: e.produto_apartamento_codigo,
      produto_nao_definido_codigo: e.produto_nao_definido_codigo,
      responsavel_contrato: e.responsavel_contrato ?? "",
      operadora_plano: e.operadora_plano ?? "",
      data_corte: e.data_corte,
      dia_movimentacao: e.dia_movimentacao,
      tipo_movimentacao: e.tipo_movimentacao ?? "Fechada",
      periodo_movimentacao: e.periodo_movimentacao,
      email_empresa: e.email_empresa ?? "",
      status_empresa: e.status_empresa ?? "Ativa",
      observacoes: e.observacoes ?? "",
      responsavel_user_id: (e as any).responsavel_user_id ?? null,
      executiva_user_id: (e as any).executiva_user_id ?? null,
      prazo: (e as any).prazo ?? "",
      grupo_contrato: (e as any).grupo_contrato ?? "",
      telefone_empresa: (e as any).telefone_empresa ?? "",
      contato_empresa: (e as any).contato_empresa ?? "",
      endereco: (e as any).endereco ?? "",
      contrato_faixa_etaria: (e as any).contrato_faixa_etaria ?? false,
      pagamento_via_deposito: (e as any).pagamento_via_deposito ?? false,
      vidas: (e as any).vidas ?? 0,
      tipo_contrato: (e as any).tipo_contrato ?? "EMPRESARIAL",
      exige_po_pc: (e as any).exige_po_pc ?? false,
      aguarda_faturamento_excel: (e as any).aguarda_faturamento_excel ?? false,
      envio_boleto_com_nota: (e as any).envio_boleto_com_nota ?? false,
      tem_coparticipacao: (e as any).tem_coparticipacao ?? false,
      nao_reajustado: (e as any).nao_reajustado ?? false,
      isento_reajuste: (e as any).isento_reajuste ?? false,
      email_financeiro_cliente: (e as any).email_financeiro_cliente ?? "",
      observacao_padrao_financeiro: (e as any).observacao_padrao_financeiro ?? "",
      tipo_financeiro: (e as any).tipo_financeiro ?? "",
      valor_enfermaria_centavos: (e as any).valor_enfermaria_centavos ?? null,
      valor_apartamento_centavos: (e as any).valor_apartamento_centavos ?? null,
      faixas_etarias: (e as any).faixas_etarias ?? null,
      periodo_especifico_cobranca: (e as any).periodo_especifico_cobranca ?? false,
      periodo_cobranca_inicio: (e as any).periodo_cobranca_inicio ?? null,
      contrato_via_portal: (e as any).contrato_via_portal ?? false,
      vencimento_competencia: (e as any).vencimento_competencia ?? "atual",


    } as any);
    setDataImplantacao((e as any).data_implantacao ?? "");
    setDataVencimentoFatura((e as any).data_vencimento_fatura ?? "");
    const diaVencimento = e.data_vencimento_fatura ?? "";
    const regraVencimento = movimentacaoPorVencimento(diaVencimento, e.tipo_movimentacao, e.tipo_contrato);
    setVencimentoOutro(diaVencimento !== "" && (
      !DIAS_VENCIMENTO_TABELA.some((dia) => dia === diaVencimento)
      || (regraVencimento.data_corte !== undefined && regraVencimento.data_corte !== e.data_corte)
      || (regraVencimento.periodo_movimentacao !== undefined && regraVencimento.periodo_movimentacao !== e.periodo_movimentacao)
    ));
    setDataEmissaoFatura((e as any).data_emissao_fatura ?? "");
    setDialogOpen(true);

    // Busca automática dos valores atuais na API da operadora quando ainda não há valores cadastrados
    const cod = (e as any).codigo_contrato;
    const semValores =
      (e as any).valor_enfermaria_centavos == null &&
      (e as any).valor_apartamento_centavos == null &&
      !(e as any).faixas_etarias;
    if (cod && semValores && (e as any).tipo_contrato !== "ADMINISTRADORA") {
      import("@/lib/valoresOperadora").then(({ buscarValoresOperadora }) =>
        buscarValoresOperadora(cod)
          .then((r) => {
            if (!r) return;
            const dt = String(r.contrato.DT_REAJUSTE).slice(0, 10).split("-").reverse().join("/");
            setForm((prev: any) =>
              r.porFaixa
                ? { ...prev, contrato_faixa_etaria: true, faixas_etarias: { enfermaria: r.enfermaria, apartamento: r.apartamento } }
                : {
                    ...prev,
                    contrato_faixa_etaria: false,
                    valor_enfermaria_centavos: r.enfermaria[0]?.centavos ?? prev.valor_enfermaria_centavos,
                    valor_apartamento_centavos: r.apartamento[0]?.centavos ?? prev.valor_apartamento_centavos,
                  },
            );
            toast({ title: "Valores atuais carregados da operadora", description: `Reajuste de ${r.contrato.TX_REAJUSTE}% em ${dt}. Confira e clique em Salvar.` });
          })
          .catch(() => {}),
      );
    }
  };

  // Abre "Editar Empresa" direto quando vindo de outra aba (ex.: duplo clique no Faturamento) via ?editar=<empresa_id>
  const [searchParams, setSearchParams] = useSearchParams();
  const editarParam = searchParams.get("editar");
  useEffect(() => {
    if (!editarParam || isLoading) return;
    const alvo = empresas.find((x) => x.id === editarParam);
    if (alvo) {
      openEdit(alvo);
    } else {
      toast({ title: "Empresa não encontrada", description: "Não foi possível abrir o cadastro desta empresa.", variant: "destructive" });
    }
    const next = new URLSearchParams(searchParams);
    next.delete("editar");
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editarParam, isLoading, empresas]);

  // Abre detalhes via ?ver=<empresa_id> (ex.: alerta global de contratos suspensos)
  const verParam = searchParams.get("ver");
  useEffect(() => {
    if (!verParam || isLoading) return;
    const alvo = empresas.find((x) => x.id === verParam);
    if (alvo) setDetailEmpresa(alvo);
    const next = new URLSearchParams(searchParams);
    next.delete("ver");
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verParam, isLoading, empresas]);

  const getResponsavelName = (empresa: Empresa) => nomeResponsavelContrato(empresa, usuarios);

  const getExecutivaName = (empresa: Empresa) =>
    nomeExecutivaResponsavel(empresa, usuarios) || "Não definida";

  const nomeProduto = (codigo: unknown) => {
    if (codigo == null) return null;
    const p = produtos.find((p) => p.codigo_produto === Number(codigo));
    return p ? `${p.codigo_produto} - ${p.nome_produto}` : `Produto ${codigo}`;
  };

  const getPlanosLabel = (empresa: Empresa) => {
    const partes: string[] = [];
    const enf = nomeProduto((empresa as any).produto_enfermaria_codigo);
    const apt = nomeProduto((empresa as any).produto_apartamento_codigo);
    if (enf) partes.push(`Enf: ${enf}`);
    if (apt) partes.push(`Apt: ${apt}`);
    if (partes.length === 0 && (empresa as any).plano?.trim()) partes.push((empresa as any).plano.trim());
    return partes.length ? partes.join(" · ") : "—";
  };

  const respOptions = useMemo(() => {
    const set = new Set<string>();
    empresas.forEach((e) => { const v = (e.responsavel_contrato ?? "").trim(); if (v) set.add(v); });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [empresas]);

  const corretoraOptions = useMemo(() => {
    const set = new Set<string>();
    empresas.forEach((e) => { const v = (e.operadora_plano ?? "").trim(); if (v) set.add(v); });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [empresas]);

  // Resultados da sincronização automática da situação do CNPJ (display-only).
  const { data: situacoesCnpj = [] } = useQuery({
    queryKey: ["empresa-cnpj-situacao"],
    queryFn: async () => {
      const { data } = await supabase.from("empresa_cnpj_situacao").select("*");
      return (data ?? []) as SituacaoCnpjRegistro[];
    },
    refetchInterval: 60000,
  });
  const situacaoPorEmpresa = useMemo(() => new Map(situacoesCnpj.map((s) => [s.empresa_id, s])), [situacoesCnpj]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    let list = empresas;
    if (isExecutivo) {
      list = list.filter((e) => (e as any).tipo_contrato !== "ADMINISTRADORA");
    }



    return list
      .filter((e) => showInativas ? e.status_empresa === "Inativa" : e.status_empresa !== "Inativa")
      .filter((e) => respFilter === "all" || (e.responsavel_contrato ?? "").trim() === respFilter)
      .filter((e) => corretoraFilter === "all" || (e.operadora_plano ?? "").trim() === corretoraFilter)
      .filter((e) => executivaFilter === "all" || ((e as any).executiva_user_id ?? "") === executivaFilter)
      .filter((e) => {
        if (filtroSuspensao === "ativos" && (e as any).contrato_suspenso) return false;
        if (filtroSuspensao === "suspensos" && !(e as any).contrato_suspenso) return false;
        if (filtroPrioridade === "todas") return true;
        if (filtroPrioridade === "somente" || filtroPrioridade === "ativas") return !!(e as any).prioridade_maxima_id;
        if (filtroPrioridade === "concluidas") return !(e as any).prioridade_maxima_id;
        return true;
      })
      .filter((e) => !filtroDivergenciaCnpj || divergenciaCnpj(situacaoPorEmpresa.get(e.id), carregarEnderecos(e.endereco, (e as any).enderecos).principal) !== null)
      .filter((e) =>
        e.nome.toLowerCase().includes(q) ||
        (e.codigo_contrato ?? "").toLowerCase().includes(q) ||
        (e.cnpj ?? "").toLowerCase().includes(q)
      )
      .sort((a, b) => {
        const pa = (a as any).prioridade_maxima_id ? 1 : 0;
        const pb = (b as any).prioridade_maxima_id ? 1 : 0;
        return pb - pa;
      });
  }, [empresas, search, showInativas, isExecutivo, user, respFilter, corretoraFilter, executivaFilter, filtroPrioridade, filtroSuspensao, filtroDivergenciaCnpj, situacaoPorEmpresa]);

  async function exportarInativasExcel() {
    const inativas = empresas
      .filter((e) => e.status_empresa === "Inativa")
      .sort((a, b) => {
        const da = (a as any).data_rescisao || "";
        const db = (b as any).data_rescisao || "";
        return db.localeCompare(da);
      });

    if (inativas.length === 0) {
      toast({ title: "Sem dados", description: "Nenhum contrato inativado encontrado.", variant: "destructive" });
      return;
    }

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Contratos Inativos");
    ws.columns = [
      { header: "Nome", key: "nome", width: 38 },
      { header: "Cód. Contrato", key: "codigo_contrato", width: 16 },
      { header: "CNPJ", key: "cnpj", width: 20 },
      { header: "Resp. Contrato", key: "responsavel_contrato", width: 24 },
      { header: "Corretora / Operadora", key: "operadora_plano", width: 24 },
      { header: "Tipo Contrato", key: "tipo_contrato", width: 16 },
      { header: "Vidas", key: "vidas", width: 10 },
      { header: "Data Implantação", key: "data_implantacao", width: 16 },
      { header: "Data Rescisão", key: "data_rescisao", width: 16 },
      { header: "E-mail Empresa", key: "email_empresa", width: 28 },
      { header: "Telefone", key: "telefone_empresa", width: 16 },
      { header: "Contato", key: "contato_empresa", width: 22 },
      { header: "Observações", key: "observacoes", width: 40 },
    ];
    ws.getRow(1).font = { bold: true };
    ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE5E7EB" } } as any;

    inativas.forEach((e: any) => {
      ws.addRow({
        nome: e.nome ?? "",
        codigo_contrato: e.codigo_contrato ?? "",
        cnpj: e.cnpj ?? "",
        responsavel_contrato: e.responsavel_contrato ?? "",
        operadora_plano: e.operadora_plano ?? "",
        tipo_contrato: e.tipo_contrato ?? "",
        vidas: e.vidas ?? 0,
        data_implantacao: formatDateBR(e.data_implantacao),
        data_rescisao: formatDateBR(e.data_rescisao),
        email_empresa: e.email_empresa ?? "",
        telefone_empresa: e.telefone_empresa ?? "",
        contato_empresa: e.contato_empresa ?? "",
        observacoes: e.observacoes ?? "",
      });
    });

    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columns.length } };

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const hoje = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `contratos-inativos-${hoje}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);

    toast({ title: "Relatório gerado", description: `${inativas.length} contrato(s) inativo(s) exportado(s).` });
  }

  async function exportarEmpresasExcel(
    rows: any[] = filtered,
    nomeArquivo = "empresas",
    aba = "Empresas",
  ) {
    if (rows.length === 0) {
      toast({ title: "Sem dados", description: "Nenhuma empresa para exportar.", variant: "destructive" });
      return;
    }

    const dia = (v: any) => (v == null || v === "" ? "" : String(v).padStart(2, "0"));
    const reais = (c: any) => (c == null ? "" : Number(c) / 100);
    const cols: { header: string; width: number; get: (e: any) => any }[] = [
      { header: "Cód. Contrato", width: 14, get: (e) => e.codigo_contrato ?? "" },
      { header: "Empresa", width: 44, get: (e) => e.nome ?? "" },
      { header: "CNPJ", width: 20, get: (e) => e.cnpj ?? "" },
      { header: "Tipo Contrato", width: 16, get: (e) => e.tipo_contrato ?? "" },
      { header: "Contrato via Portal", width: 18, get: (e) => (e.contrato_via_portal ? "Sim" : "Não") },
      { header: "Status", width: 12, get: (e) => e.status_empresa ?? "" },
      { header: "Vidas", width: 10, get: (e) => e.vidas ?? 0 },
      { header: "Responsável Contrato", width: 28, get: (e) => getResponsavelName(e) },
      { header: "Executiva Responsável", width: 32, get: (e) => nomeExecutivaResponsavel(e, usuarios) },
      { header: "Corretora / Operadora", width: 24, get: (e) => e.operadora_plano ?? "" },
      { header: "Tipo Movimentação", width: 18, get: (e) => e.tipo_movimentacao ?? "" },
      { header: "Dia Corte", width: 10, get: (e) => dia(e.data_corte) },
      { header: "Dia Emissão Fatura", width: 12, get: (e) => dia(e.data_emissao_fatura) },
      { header: "Dia Vencimento Fatura", width: 12, get: (e) => dia(e.data_vencimento_fatura) },
      { header: "Data Implantação", width: 16, get: (e) => (e.data_implantacao ? formatDateBR(e.data_implantacao) : "") },
      { header: "Data Rescisão", width: 16, get: (e) => (e.data_rescisao ? formatDateBR(e.data_rescisao) : "") },
      { header: "Valor Enfermaria (R$)", width: 16, get: (e) => reais(e.valor_enfermaria_centavos) },
      { header: "Valor Apartamento (R$)", width: 16, get: (e) => reais(e.valor_apartamento_centavos) },
      { header: "E-mail Empresa", width: 28, get: (e) => e.email_empresa ?? "" },
      { header: "Telefone", width: 16, get: (e) => e.telefone_empresa ?? "" },
      { header: "Contato", width: 22, get: (e) => e.contato_empresa ?? "" },
      { header: "Endereço", width: 40, get: (e) => e.endereco ?? "" },
    ];

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(aba);
    ws.columns = cols.map((c, i) => ({ header: c.header, key: `c${i}`, width: c.width }));
    ws.getRow(1).font = { bold: true };
    ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE5E7EB" } } as any;

    [...rows]
      .sort((a: any, b: any) => String(a.nome ?? "").localeCompare(String(b.nome ?? ""), "pt-BR"))
      .forEach((e: any) => {
        const row: Record<string, any> = {};
        cols.forEach((c, i) => { row[`c${i}`] = c.get(e); });
        ws.addRow(row);
      });
    ws.getColumn(17).numFmt = '#,##0.00';
    ws.getColumn(18).numFmt = '#,##0.00';

    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columns.length } };
    ws.views = [{ state: "frozen", ySplit: 1 }];

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const hoje = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `${nomeArquivo}-${hoje}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);

    toast({ title: "Exportação concluída", description: `${rows.length} empresa(s) exportada(s).` });
  }

  function exportarAte99Vidas() {
    const ate99 = (empresas as any[]).filter((e) => {
      const ativa = (e.status_empresa ?? "Ativa") === "Ativa" && !e.data_rescisao;
      const v = Number(e.vidas ?? 0);
      return ativa && v > 0 && v <= 99;
    });
    if (ate99.length === 0) {
      toast({ title: "Sem dados", description: "Nenhuma empresa com até 99 vidas ativas.", variant: "destructive" });
      return;
    }
    exportarEmpresasExcel(ate99, "empresas-ate-99-vidas", "Até 99 vidas");
  }


  return (
    <>
      <ResponsavelLockDialog
        open={respLockOpen}
        onOpenChange={setRespLockOpen}
        onUnlocked={() => setRespUnlocked(true)}
        currentUsername={currentUsername}
      />
      <div className="space-y-6">



        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
              <span className="text-primary">Empresas</span>
            </h1>
            <p className="text-sm text-muted-foreground mt-1.5">
              {`${filtered.length} empresa(s) ${showInativas ? "inativas" : "ativas"}`}
            </p>
          </div>
          {(canEdit && !isEnfermeira) && (
            <div className="flex items-center gap-2 flex-wrap justify-end">
              <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleImport} />
              {(isAdmin || isFinanceiro) && (
                <Button variant="outline" className="rounded-lg" onClick={handleGerarMovimentacoes} disabled={gerandoMov}>
                  <RefreshCw className={cn("mr-2 h-4 w-4", gerandoMov && "animate-spin")} />
                  {gerandoMov ? "Gerando..." : "Gerar Movimentação"}
                </Button>
              )}
              {canFullEdit && (
                <Button
                  variant="default"
                  className="rounded-lg"
                  onClick={handleGerarPrimeiraMensalidade}
                  disabled={gerandoPrimeira}
                  title="Gera a Primeira Mensalidade no Financeiro e a primeira movimentação do mês para contratos novos"
                >
                  <RefreshCw className={cn("mr-2 h-4 w-4", gerandoPrimeira && "animate-spin")} />
                  {gerandoPrimeira ? "Gerando..." : "Gerar 1ª Mensalidade"}
                </Button>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="rounded-lg">
                    <MoreHorizontal className="mr-2 h-4 w-4" />Ações
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64 bg-popover z-50">
                  <DropdownMenuLabel>Planilhas</DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => exportarEmpresasExcel()}>
                    <FileSpreadsheet className="mr-2 h-4 w-4" />Exportar Excel
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={exportarAte99Vidas}>
                    <Users className="mr-2 h-4 w-4" />Empresas até 99 vidas
                  </DropdownMenuItem>

                  {canFullEdit && (
                    <DropdownMenuItem onClick={() => fileInputRef.current?.click()} disabled={importMutation.isPending}>
                      <Upload className="mr-2 h-4 w-4" />{importMutation.isPending ? "Importando..." : "Importar Excel"}
                    </DropdownMenuItem>
                  )}
                  {canFullEdit && isAdmin && (
                    <DropdownMenuItem onClick={() => setImportValoresOpen(true)}>
                      <FileSpreadsheet className="mr-2 h-4 w-4" />Importar Valores
                    </DropdownMenuItem>
                  )}
                  {canFullEdit && (
                    <DropdownMenuItem onClick={() => setAtualizarValoresOpen(true)}>
                      <RefreshCw className="mr-2 h-4 w-4" />Atualizar valores da operadora
                    </DropdownMenuItem>
                  )}
                  {canFullEdit && isAdmin && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuLabel>Manutenção</DropdownMenuLabel>
                      <DropdownMenuItem onClick={() => setRecalcVidasOpen(true)}>
                        <Users className="mr-2 h-4 w-4" />Recalcular Vidas
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={handleRevisarEmpresas} disabled={loadingRevisao}>
                        <Search className="mr-2 h-4 w-4" />{loadingRevisao ? "Revisando..." : "Verificar Empresas e Duplicidade"}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={handleGerarMovimentacoes} disabled={gerandoMov}>
                        <RefreshCw className={cn("mr-2 h-4 w-4", gerandoMov && "animate-spin")} />
                        {gerandoMov ? "Gerando..." : "Gerar Movimentação (novos contratos)"}
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>

              <Dialog open={dialogOpen && !isExecutivo && !isEnfermeira} onOpenChange={(open) => {
                setDialogOpen(open);
                if (open && !editingId && !draftEmpresaId) {
                  setDraftEmpresaId(crypto.randomUUID());
                }
                if (!open) resetForm();
              }}>

                {canFullEdit && (
                  <DialogTrigger asChild>
                    <Button className="rounded-lg"><Plus className="mr-2 h-4 w-4" />Nova Empresa</Button>
                  </DialogTrigger>
                )}
                <DialogContent className="sm:max-w-4xl max-h-[92vh] p-0 rounded-xl overflow-hidden flex flex-col">
                  <DialogHeader className="px-6 py-4 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80 sticky top-0 z-10">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <DialogTitle className="flex items-center gap-2 text-lg">
                          <Building2 className="h-5 w-5 text-primary" />
                          {editingId ? "Editar Empresa" : "Nova Empresa"}
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                          Preencha as informações da empresa. Campos com * são obrigatórios.
                        </DialogDescription>
                      </div>
                      {!editingId && (
                        <>
                          <input
                            ref={anexoInputRef}
                            type="file"
                            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setImportingAnexo(true);
                              try {
                                const data = await parseAnexo1(file);
                                setForm((prev: any) => ({
                                  ...prev,
                                  nome: data.nome ?? prev.nome,
                                  cnpj: data.cnpj ?? prev.cnpj,
                                  telefone_empresa: data.telefone ?? prev.telefone_empresa,
                                  email_empresa: data.email ?? prev.email_empresa,
                                  contato_empresa: data.responsavel ?? prev.contato_empresa,
                                  vidas: data.vidas ?? prev.vidas,
                                  valor_enfermaria_centavos:
                                    data.valor_enfermaria_reais != null
                                      ? Math.round(data.valor_enfermaria_reais * 100)
                                      : prev.valor_enfermaria_centavos,
                                  valor_apartamento_centavos:
                                    data.valor_apartamento_reais != null
                                      ? Math.round(data.valor_apartamento_reais * 100)
                                      : prev.valor_apartamento_centavos,
                                  ...(data.faixas_etarias
                                    ? { contrato_faixa_etaria: true, faixas_etarias: data.faixas_etarias }
                                    : {}),
                                }));
                                if (data.data_implantacao) setDataImplantacao(data.data_implantacao);
                                if (data.dia_vencimento) alterarVencimentoFatura(data.dia_vencimento);
                                toast({
                                  title: "Anexo 1 importado",
                                  description: data.faixas_etarias
                                    ? "Valores por faixa etária localizados na Tabela de Adesão. Confira os campos preenchidos."
                                    : "Confira os campos preenchidos automaticamente.",
                                });
                              } catch (err: any) {
                                console.error(err);
                                toast({ title: "Erro ao importar Anexo 1", description: err?.message ?? "Falha ao processar o arquivo.", variant: "destructive" });
                              } finally {
                                setImportingAnexo(false);
                                if (anexoInputRef.current) anexoInputRef.current.value = "";
                              }
                            }}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="rounded-lg shrink-0"
                            disabled={importingAnexo}
                            onClick={() => anexoInputRef.current?.click()}
                          >
                            {importingAnexo ? (
                              <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Importando...</>
                            ) : (
                              <><FileUp className="mr-2 h-4 w-4" />Importar Anexo 1</>
                            )}
                          </Button>
                        </>
                      )}
                    </div>
                  </DialogHeader>

                  <form
                    onSubmit={(e) => { e.preventDefault(); upsert.mutate(form); }}
                    className="flex-1 flex flex-col overflow-hidden"
                  >
                    <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2 flex items-center gap-2 pb-1 border-b">
                        <Users className="h-4 w-4 text-primary" />
                        <h3 className="text-sm font-semibold">Identificação</h3>
                        <span className="text-xs text-muted-foreground">· Dados básicos da empresa</span>
                      </div>


                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Nome *</Label>
                        <Input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} required className="rounded-lg" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Razão Social</Label>
                        <Input value={form.razao_social ?? ""} onChange={(e) => setForm({ ...form, razao_social: e.target.value })} className="rounded-lg" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Nome Fantasia</Label>
                        <Input value={form.nome_fantasia ?? ""} onChange={(e) => setForm({ ...form, nome_fantasia: e.target.value })} placeholder="Nome fantasia não informado" className="rounded-lg" />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Label className="text-sm font-medium">CNPJ</Label>
                          <SeloSituacaoCnpj situacao={situacaoConsultaCnpj} />
                        </div>
                        <Input value={form.cnpj ?? ""} onChange={(e) => setForm({ ...form, cnpj: e.target.value })} className="rounded-lg" />
                        <ConsultarCnpj key={editingId ?? "novo"} cnpj={form.cnpj ?? ""} onAplicar={aplicarDadosCnpj} onDados={registrarSituacaoCnpj} />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Código do Contrato *</Label>
                        <Input value={form.codigo_contrato ?? ""} onChange={(e) => setForm({ ...form, codigo_contrato: e.target.value })} required className="rounded-lg" />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <Label className="text-sm font-medium">Responsável pelo Contrato *</Label>
                          {editingId && (form as any).tipo_contrato !== "ADMINISTRADORA" && (
                            respUnlocked ? (
                              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                                <Unlock className="h-3 w-3" /> Liberado
                              </span>
                            ) : (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-6 px-2 gap-1 text-[11px] text-muted-foreground hover:text-primary"
                                onClick={() => setRespLockOpen(true)}
                              >
                                <Lock className="h-3 w-3" /> Bloqueado — alterar
                              </Button>
                            )
                          )}
                        </div>
                        {(form as any).tipo_contrato === "ADMINISTRADORA" ? (
                          <Input
                            value={(form as any).responsavel_contrato || "Márcia Cristina"}
                            readOnly
                            className="rounded-lg bg-muted transition-all duration-300 animate-fade-in"
                          />
                        ) : (
                          <Select
                            value={form.responsavel_user_id ?? ""}
                            onValueChange={(v) => setForm({ ...form, responsavel_user_id: v || null })}
                            disabled={!!editingId && !respUnlocked}
                          >
                            <SelectTrigger aria-label="Responsável pelo Contrato" className="rounded-lg"><SelectValue placeholder={cadastroLoading ? "Carregando responsáveis..." : "Selecione o responsável"} /></SelectTrigger>
                            <SelectContent>
                              {editingId && form.responsavel_user_id && !comunUsers.some((u) => u.user_id === form.responsavel_user_id) && (
                                <SelectItem value={form.responsavel_user_id} disabled>
                                  {form.responsavel_contrato || "Responsável atual"} (responsável atual)
                                </SelectItem>
                              )}
                              {comunUsers.map((u) => (
                                <SelectItem key={u.user_id} value={u.user_id}>
                                  {u.display_name || u.user_id}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                        {cadastroError && <p className="text-xs text-destructive">Não foi possível carregar os responsáveis do Cadastro. Tente novamente.</p>}
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Executiva Responsável</Label>
                        <Select
                          value={(form as any).executiva_user_id ?? ""}
                          onValueChange={(v) => setForm({ ...form, executiva_user_id: v || null } as any)}
                        >
                          <SelectTrigger className="rounded-lg"><SelectValue placeholder="Selecione a executiva" /></SelectTrigger>
                          <SelectContent>
                            {executivoUsers.map((u) => (
                              <SelectItem key={u.user_id} value={u.user_id}>
                                {u.display_name || u.username || u.user_id}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="sm:col-span-2 flex items-center gap-2 pb-1 mt-2 border-b">
                        <CalendarIcon className="h-4 w-4 text-primary" />
                        <h3 className="text-sm font-semibold">Datas & Faturamento</h3>
                        <span className="text-xs text-muted-foreground">· Implantação e dias de fatura</span>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Data de Implantação *</Label>
                        <Input type="date" value={dataImplantacao} onChange={(e) => setDataImplantacao(e.target.value)} required className="rounded-lg" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Dia Vencimento Fatura (1-31) *</Label>
                        <Select
                          value={vencimentoOutro ? "outro" : dataVencimentoFatura === "" ? "" : String(dataVencimentoFatura)}
                          onValueChange={(valor) => {
                            if (valor === "outro") setVencimentoOutro(true);
                            else alterarVencimentoFatura(Number(valor));
                          }}
                        >
                          <SelectTrigger aria-label="Dia Vencimento Fatura" className="rounded-lg"><SelectValue placeholder="Selecione" /></SelectTrigger>
                          <SelectContent>
                            {DIAS_VENCIMENTO_TABELA.map((dia) => <SelectItem key={dia} value={String(dia)}>Dia {String(dia).padStart(2, "0")}</SelectItem>)}
                            <SelectItem value="outro">Outro</SelectItem>
                          </SelectContent>
                        </Select>
                        {vencimentoOutro && (
                          <Input aria-label="Outro dia de vencimento" type="number" min={1} max={31} value={dataVencimentoFatura} onChange={(e) => setDataVencimentoFatura(e.target.value ? Number(e.target.value) : "")} required placeholder="Informe o dia" className="rounded-lg" />
                        )}
                       </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Competência do Vencimento</Label>
                        <Select
                          value={((form as any).vencimento_competencia as string) || "atual"}
                          onValueChange={(v) => setForm({ ...form, vencimento_competencia: v } as any)}
                        >
                          <SelectTrigger className="rounded-lg"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="anterior">Mês anterior</SelectItem>
                            <SelectItem value="atual">Mês atual (padrão)</SelectItem>
                            <SelectItem value="posterior">Mês posterior</SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">
                          {(() => {
                            const dia = Number(dataVencimentoFatura) || 25;
                            const d2 = String(Math.min(Math.max(dia, 1), 31)).padStart(2, "0");
                            const regra = ((form as any).vencimento_competencia as string) || "atual";
                            const mesEx = regra === "anterior" ? "09" : regra === "posterior" ? "11" : "10";
                            return `Faturamento de Outubro → vence em ${d2}/${mesEx}.`;
                          })()}
                        </p>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Dia Emissão Fatura (1-31) *</Label>
                        <Input type="number" min={1} max={31} value={dataEmissaoFatura} onChange={(e) => setDataEmissaoFatura(e.target.value ? Number(e.target.value) : "")} required placeholder="Ex: 5" className="rounded-lg" />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <Label htmlFor="empresa-corretora" className="text-sm font-medium">Corretora</Label>
                          {(isAdmin || (role === "comum" && comunUsers.some((u) => u.user_id === user?.id))) && <NovaCorretoraDialog catalogo={catalogoCorretoras} onSalva={(rotulo) => setForm((prev) => ({ ...prev, operadora_plano: rotulo }))} />}
                        </div>
                        <Input id="empresa-corretora" list="corretoras-catalogo" value={form.operadora_plano ?? ""} onChange={(e) => setForm({ ...form, operadora_plano: e.target.value })} placeholder="Digite o nome ou o código" className="rounded-lg" />
                        <datalist id="corretoras-catalogo">
                          {catalogoCorretoras.map((c) => <option key={c.codigo} value={rotuloCorretora(c)} />)}
                        </datalist>
                        {corretorasErro && <p role="alert" className="text-xs text-destructive">Não foi possível carregar as novas corretoras. Feche e abra o cadastro para tentar novamente.</p>}
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Vidas Ativas</Label>
                        <Input type="number" min={0} value={(form as any).vidas ?? 0} onChange={(e) => setForm({ ...form, vidas: e.target.value ? Number(e.target.value) : 0 } as any)} placeholder="0" className="rounded-lg" />
                      </div>
                      <div className="sm:col-span-2 flex items-center gap-2 pb-1 mt-2 border-b">
                        <FileText className="h-4 w-4 text-primary" />
                        <h3 className="text-sm font-semibold">Contrato & Movimentação</h3>
                        <span className="text-xs text-muted-foreground">· Tipo, período e corte</span>
                      </div>
                      <div className="space-y-2 sm:col-span-2">
                        <Label className="text-sm font-medium">Tipo de Contrato *</Label>
                        <Select
                          value={(form as any).tipo_contrato ?? "EMPRESARIAL"}
                          onValueChange={(v) => setForm((prev) => {
                            const next: any = { ...prev, tipo_contrato: v };
                            if (v === "ADMINISTRADORA") {
                              next.responsavel_contrato = "Márcia Cristina";
                              next.responsavel_user_id = null;
                            } else if ((prev as any).responsavel_contrato === "Márcia Cristina") {
                              next.responsavel_contrato = "";
                            }
                            return next;
                          })}
                        >
                          <SelectTrigger className="rounded-lg"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="EMPRESARIAL">Empresarial</SelectItem>
                            <SelectItem value="ADMINISTRADORA">Administradora</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      {(form as any).tipo_contrato !== "ADMINISTRADORA" && (
                        <div className="space-y-2 animate-fade-in">
                          <Label className="text-sm font-medium">Tipo de Movimentação *</Label>
                          <Select value={form.tipo_movimentacao ?? "Fechada"} onValueChange={(v) => setForm((prev) => ({ ...prev, tipo_movimentacao: v, ...movimentacaoPorVencimento(dataVencimentoFatura, v, prev.tipo_contrato, vencimentoOutro) }))}>
                            <SelectTrigger className="rounded-lg"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Diária">Diário</SelectItem>
                              <SelectItem value="Fechada">Período</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                      {(form as any).tipo_contrato !== "ADMINISTRADORA" && form.tipo_movimentacao === "Fechada" && (
                        <div className="space-y-2 animate-fade-in">
                          <Label className="text-sm font-medium">Período de Movimentação *</Label>
                          <Select value={form.periodo_movimentacao ?? ""} onValueChange={(v) => setForm({ ...form, periodo_movimentacao: v })}>
                            <SelectTrigger className="rounded-lg"><SelectValue placeholder="Selecione" /></SelectTrigger>
                            <SelectContent>
                              {PERIODOS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                      {((form as any).tipo_contrato === "ADMINISTRADORA" || form.tipo_movimentacao === "Diária") && (
                        <div className="space-y-2 animate-fade-in">
                          <Label className="text-sm font-medium">Data de Corte *</Label>
                          {(form as any).tipo_contrato === "ADMINISTRADORA" ? (
                            <Select value={form.data_corte ? String(form.data_corte) : ""} onValueChange={(v) => setForm({ ...form, data_corte: Number(v) })}>
                              <SelectTrigger className="rounded-lg"><SelectValue placeholder="Selecione" /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="1">Dia 01</SelectItem>
                                <SelectItem value="5">Dia 05</SelectItem>
                                <SelectItem value="10">Dia 10</SelectItem>
                                <SelectItem value="20">Dia 20</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <Input type="number" min={1} max={31} value={form.data_corte ?? ""} onChange={(e) => setForm({ ...form, data_corte: e.target.value ? Number(e.target.value) : null })} required className="rounded-lg" />
                          )}
                        </div>
                      )}
                      {(form as any).tipo_contrato !== "ADMINISTRADORA" && (
                        <>
                          <div className="sm:col-span-2 flex items-center gap-2 pb-1 mt-2 border-b animate-fade-in">
                            <Phone className="h-4 w-4 text-primary" />
                            <h3 className="text-sm font-semibold">Contato</h3>
                            <span className="text-xs text-muted-foreground">· Canais e responsável</span>
                          </div>
                          <div className="space-y-2 animate-fade-in">
                            <Label className="text-sm font-medium">E-mail da Empresa</Label>
                            <Input type="email" value={form.email_empresa ?? ""} onChange={(e) => setForm({ ...form, email_empresa: e.target.value })} className="rounded-lg" />
                          </div>
                          <div className="space-y-2 animate-fade-in">
                            <Label className="text-sm font-medium">Telefone da Empresa</Label>
                            <Input value={(form as any).telefone_empresa ?? ""} onChange={(e) => setForm({ ...form, telefone_empresa: e.target.value } as any)} placeholder="(92) 99999-9999" className="rounded-lg" />
                          </div>
                          <div className="space-y-2 animate-fade-in">
                            <Label className="text-sm font-medium">Contato da Empresa</Label>
                            <Input value={(form as any).contato_empresa ?? ""} onChange={(e) => setForm({ ...form, contato_empresa: e.target.value } as any)} placeholder="Nome do contato" className="rounded-lg" />
                          </div>
                          <div className="space-y-2 animate-fade-in sm:col-span-2">
                            <EmpresaEnderecosFields value={enderecos} onChange={setEnderecos} />
                          </div>
                          <div className="space-y-2 animate-fade-in">
                            <Label className="text-sm font-medium">Prazo (Entrada sem carência)</Label>
                            <Input value={(form as any).prazo ?? ""} onChange={(e) => setForm({ ...form, prazo: e.target.value } as any)} placeholder="Ex: 30 dias" className="rounded-lg" />
                          </div>
                          <div className="space-y-2 animate-fade-in">
                            <Label className="text-sm font-medium">Grupo de Contrato</Label>
                            <Select value={(form as any).grupo_contrato ?? ""} onValueChange={(v) => setForm({ ...form, grupo_contrato: v } as any)}>
                              <SelectTrigger className="rounded-lg"><SelectValue placeholder="Selecione o grupo" /></SelectTrigger>
                              <SelectContent>
                                {GRUPO_CONTRATO_OPTIONS.map((opt) => (
                                  <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </>
                      )}
                      <div className="sm:col-span-2 flex items-center gap-2 pb-1 mt-2 border-b">
                        <Wallet className="h-4 w-4 text-primary" />
                        <h3 className="text-sm font-semibold">Produto & Valores</h3>
                        <span className="text-xs text-muted-foreground">· Produto contratado e forma de cobrança</span>
                        {(form as any).tipo_contrato !== "ADMINISTRADORA" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="ml-auto h-7 text-xs"
                            onClick={async () => {
                              const cod = (form as any).codigo_contrato;
                              if (!cod) { toast({ title: "Informe o código do contrato", variant: "destructive" }); return; }
                              try {
                                const { buscarValoresOperadora } = await import("@/lib/valoresOperadora");
                                const r = await buscarValoresOperadora(cod);
                                if (!r) { toast({ title: "Contrato não encontrado na operadora", description: `NR_CONTRATO ${cod}` }); return; }
                                const dt = String(r.contrato.DT_REAJUSTE).slice(0, 10).split("-").reverse().join("/");
                                const vinculos = vinculosDaOperadora(r.contrato.PLANOS ?? [], produtos);
                                setForm((prev: any) => r.porFaixa
                                  ? { ...prev, ...vinculos, contrato_faixa_etaria: true, faixas_etarias: { enfermaria: r.enfermaria, apartamento: r.apartamento } }
                                  : {
                                      ...prev,
                                      ...vinculos,
                                      contrato_faixa_etaria: false,
                                      valor_enfermaria_centavos: r.enfermaria[0]?.centavos ?? prev.valor_enfermaria_centavos,
                                      valor_apartamento_centavos: r.apartamento[0]?.centavos ?? prev.valor_apartamento_centavos,
                                    });
                                toast({ title: "Valores atuais carregados", description: `Reajuste de ${r.contrato.TX_REAJUSTE}% em ${dt}. Confira e clique em Salvar.` });
                              } catch (e: any) {
                                toast({ title: "Erro ao consultar a operadora", description: e?.message, variant: "destructive" });
                              }
                            }}
                          >
                            Buscar valores da operadora
                          </Button>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Classificação</Label>
                        <Select
                          value={(form as any).classificacao || SEM_CLASSIFICACAO}
                          onValueChange={(v) => setForm({ ...form, classificacao: v === SEM_CLASSIFICACAO ? "" : v } as any)}
                        >
                          <SelectTrigger className="rounded-lg"><SelectValue placeholder="Selecione a classificação" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value={SEM_CLASSIFICACAO}>Sem classificação</SelectItem>
                            {CLASSIFICACAO_OPTIONS.map((opt) => (
                              <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Status da Empresa</Label>
                        <Select value={form.status_empresa ?? "Ativa"} onValueChange={(v) => setForm({ ...form, status_empresa: v })}>
                          <SelectTrigger className="rounded-lg"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Ativa">Ativa</SelectItem>
                            <SelectItem value="Inativa">Inativa</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <ProdutosContratoFields
                        form={form} produtos={produtos} loading={produtosLoading} error={produtosError}
                        administradorContrato={form.tipo_contrato === "ADMINISTRADORA"}
                        onChange={patch => setForm(prev => ({ ...prev, ...patch }))}
                      />
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Contrato por Faixa Etária</Label>
                        <div className="flex items-center gap-3 h-10 px-3 rounded-lg border bg-background">
                          <Switch
                            checked={!!(form as any).contrato_faixa_etaria}
                            onCheckedChange={(v) => setForm({ ...form, contrato_faixa_etaria: v } as any)}
                          />
                          <span className="text-sm text-muted-foreground">
                            {(form as any).contrato_faixa_etaria ? "Sim" : "Não"}
                          </span>
                        </div>
                      </div>
                      <div className="space-y-2 sm:col-span-2">
                        <Label className="text-sm font-medium">Pagamento via depósito</Label>
                        <div className="flex items-center gap-3 h-10 px-3 rounded-lg border bg-background">
                          <Switch
                            checked={!!(form as any).pagamento_via_deposito}
                            onCheckedChange={(v) => setForm({ ...form, pagamento_via_deposito: v } as any)}
                          />
                          <span className="text-sm text-muted-foreground">
                            {(form as any).pagamento_via_deposito
                              ? "Ativo — histórico exibirá os dados bancários para depósito"
                              : "Inativo — histórico exibirá o aviso de boleto DDA"}
                          </span>
                        </div>
                      </div>
                      <div className="space-y-2 sm:col-span-2">
                        <Label className="text-sm font-medium">Contrato pelo Portal</Label>
                        <div className="flex items-center gap-3 h-10 px-3 rounded-lg border bg-background">
                          <Switch
                            checked={!!(form as any).contrato_via_portal}
                            onCheckedChange={(v) => setForm({ ...form, contrato_via_portal: v } as any)}
                          />
                          <span className="text-sm text-muted-foreground">
                            {(form as any).contrato_via_portal
                              ? "Sim — movimentação é feita pelo portal"
                              : "Não"}
                          </span>
                        </div>
                      </div>


                    </div>

                    {/* Tabela de Faixas Etárias — quando contrato é por faixa */}
                    {(form as any).contrato_faixa_etaria && (form as any).tipo_contrato !== "ADMINISTRADORA" && (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-semibold">Valores por Faixa Etária</h3>
                          <span className="text-xs text-muted-foreground">
                            Preencha os valores por faixa de idade (em R$)
                          </span>
                        </div>
                        <div className="rounded-lg border border-border overflow-hidden bg-background">
                          <Table>
                            <TableHeader>
                              <TableRow className="bg-accent/30">
                                <TableHead className="font-semibold">Faixa</TableHead>
                                <TableHead className="font-semibold text-right">Enfermaria (R$)</TableHead>
                                <TableHead className="font-semibold text-right">Apartamento (R$)</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {FAIXAS_ETARIAS.map((f) => {
                                const fe = ((form as any).faixas_etarias ?? {}) as any;
                                const enfArr: any[] = Array.isArray(fe.enfermaria) ? fe.enfermaria : [];
                                const aptArr: any[] = Array.isArray(fe.apartamento) ? fe.apartamento : [];
                                const enfItem = enfArr.find((x) => x.ini === f.idade_inicial && x.fim === f.idade_final);
                                const aptItem = aptArr.find((x) => x.ini === f.idade_inicial && x.fim === f.idade_final);
                                const setValor = (mod: "enfermaria" | "apartamento", centavos: number | null) => {
                                  const current = ((form as any).faixas_etarias ?? {}) as any;
                                  const list: any[] = Array.isArray(current[mod]) ? [...current[mod]] : [];
                                  const idx = list.findIndex((x) => x.ini === f.idade_inicial && x.fim === f.idade_final);
                                  if (centavos == null || centavos === 0) {
                                    if (idx >= 0) list.splice(idx, 1);
                                  } else {
                                    const entry = { ini: f.idade_inicial, fim: f.idade_final, centavos };
                                    if (idx >= 0) list[idx] = entry; else list.push(entry);
                                  }
                                  setForm({
                                    ...form,
                                    faixas_etarias: {
                                      enfermaria: mod === "enfermaria" ? list : (current.enfermaria ?? []),
                                      apartamento: mod === "apartamento" ? list : (current.apartamento ?? []),
                                    },
                                  } as any);
                                };
                                const toInput = (c?: number) =>
                                  c != null && c > 0 ? (c / 100).toString() : "";
                                const parseInput = (v: string): number | null => {
                                  if (v === "") return null;
                                  const n = Math.round(parseFloat(v.replace(",", ".")) * 100);
                                  return Number.isFinite(n) ? n : null;
                                };
                                return (
                                  <TableRow key={`${f.idade_inicial}-${f.idade_final}`}>
                                    <TableCell className="font-medium">{labelFaixa(f.idade_inicial, f.idade_final)}</TableCell>
                                    <TableCell className="text-right">
                                      <Input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        inputMode="decimal"
                                        placeholder="0,00"
                                        value={toInput(enfItem?.centavos)}
                                        onChange={(e) => setValor("enfermaria", parseInput(e.target.value))}
                                        className="rounded-md h-8 text-right tabular-nums"
                                      />
                                    </TableCell>
                                    <TableCell className="text-right">
                                      <Input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        inputMode="decimal"
                                        placeholder="0,00"
                                        value={toInput(aptItem?.centavos)}
                                        onChange={(e) => setValor("apartamento", parseInput(e.target.value))}
                                        className="rounded-md h-8 text-right tabular-nums"
                                      />
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Deixe em branco as faixas não aplicáveis. Esses valores podem ser revistos depois em "Valores e Faixa Etária".
                        </p>
                      </div>
                    )}



                    {/* Configurações Financeiras — admin e financeiro */}
                    {(isAdmin || isFinanceiro) && (
                      <div className="space-y-3 rounded-xl border bg-muted/30 p-4">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-semibold">Configurações Financeiras</h3>
                          <span className="text-xs text-muted-foreground">(admin e financeiro)</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-2">
                            <Label className="text-sm font-medium">Tipo (Financeiro)</Label>
                            <Select
                              value={(form as any).tipo_financeiro || ""}
                              onValueChange={(v) => setForm({ ...form, tipo_financeiro: v } as any)}
                            >
                              <SelectTrigger className="rounded-lg">
                                <SelectValue placeholder="Selecione" />
                              </SelectTrigger>
                              <SelectContent>
                                {TIPOS_FINANCEIRO.map((t) => (
                                  <SelectItem key={t} value={t}>
                                    {t}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label className="text-sm font-medium">E-mail financeiro do cliente</Label>
                            <Input
                              type="email"
                              value={(form as any).email_financeiro_cliente ?? ""}
                              onChange={(e) =>
                                setForm({ ...form, email_financeiro_cliente: e.target.value } as any)
                              }
                              className="rounded-lg"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-sm font-medium">Exige PO/PC?</Label>
                            <div className="flex items-center gap-3 h-10 px-3 rounded-lg border bg-background">
                              <Switch
                                checked={!!(form as any).exige_po_pc}
                                onCheckedChange={(v) =>
                                  setForm({ ...form, exige_po_pc: v } as any)
                                }
                              />
                              <span className="text-sm text-muted-foreground">
                                {(form as any).exige_po_pc ? "Sim" : "Não"}
                              </span>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label className="text-sm font-medium">
                              Excel anexado = Aguardando faturamento?
                            </Label>
                            <div className="flex items-center gap-3 h-10 px-3 rounded-lg border bg-background">
                              <Switch
                                checked={!!(form as any).aguarda_faturamento_excel}
                                onCheckedChange={(v) =>
                                  setForm({ ...form, aguarda_faturamento_excel: v } as any)
                                }
                              />
                              <span className="text-sm text-muted-foreground">
                                {(form as any).aguarda_faturamento_excel ? "Sim" : "Não"}
                              </span>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label className="text-sm font-medium">
                              Envio do boleto junto com a nota
                            </Label>
                            <div className="flex items-center gap-3 h-10 px-3 rounded-lg border bg-background">
                              <Switch
                                checked={!!(form as any).envio_boleto_com_nota}
                                onCheckedChange={(v) =>
                                  setForm({ ...form, envio_boleto_com_nota: v } as any)
                                }
                              />
                              <span className="text-sm text-muted-foreground">
                                {(form as any).envio_boleto_com_nota ? "Sim" : "Não"}
                              </span>
                            </div>
                          </div>
                          <div className="space-y-2 sm:col-span-2">
                            <Label className="text-sm font-medium">Período de cobrança</Label>
                            <p className="text-xs text-muted-foreground">
                              Marque para empresas faturadas por intervalo específico de 30 dias (ex.: 13/05 à 12/06).
                            </p>
                            <div className="flex items-center gap-3 h-10 px-3 rounded-lg border bg-background">
                              <Switch
                                checked={!!(form as any).periodo_especifico_cobranca}
                                onCheckedChange={(v) =>
                                  setForm({
                                    ...form,
                                    periodo_especifico_cobranca: v,
                                    periodo_cobranca_inicio: v ? (form as any).periodo_cobranca_inicio : null,
                                  } as any)
                                }
                              />
                              <span className="text-sm text-muted-foreground">
                                {(form as any).periodo_especifico_cobranca ? "Sim" : "Não"}
                              </span>
                            </div>
                            {(form as any).periodo_especifico_cobranca && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                                <div className="space-y-1.5">
                                  <Label className="text-xs">Data inicial do período</Label>
                                  <IsoDatePicker
                                    value={(form as any).periodo_cobranca_inicio}
                                    onChange={(v) =>
                                      setForm({
                                        ...form,
                                        periodo_cobranca_inicio: v,
                                      } as any)
                                    }
                                  />
                                </div>
                                <div className="space-y-1.5">
                                  <Label className="text-xs text-muted-foreground">
                                    Data final (calculada automaticamente)
                                  </Label>
                                  {(() => {
                                    const inicio = (form as any).periodo_cobranca_inicio;
                                    if (!inicio) {
                                      return (
                                        <div className="text-xs text-muted-foreground italic h-10 flex items-center px-3">
                                          Informe a data inicial.
                                        </div>
                                      );
                                    }
                                    const intervalo = calcularPeriodoCobranca(inicio, inicio.slice(0, 7));
                                    if (!intervalo) {
                                      return (
                                        <div className="text-xs text-destructive h-10 flex items-center px-3">
                                          Data inválida.
                                        </div>
                                      );
                                    }
                                    return (
                                      <div className="rounded-lg border bg-muted/40 px-3 h-10 flex items-center text-sm font-medium">
                                        {formatPeriodoCobranca(intervalo.inicio, intervalo.fim)}
                                      </div>
                                    );
                                  })()}
                                </div>
                              </div>
                            )}
                          </div>
                          <div className="space-y-2">
                            <Label className="text-sm font-medium">Coparticipação</Label>
                            <div className="flex items-center gap-3 h-10 px-3 rounded-lg border bg-background">
                              <Switch
                                checked={!!(form as any).tem_coparticipacao}
                                onCheckedChange={(v) =>
                                  setForm({ ...form, tem_coparticipacao: v } as any)
                                }
                              />
                              <span className="text-sm text-muted-foreground">
                                {(form as any).tem_coparticipacao ? "Sim" : "Não"}
                              </span>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label className="text-sm font-medium">Não reajustado</Label>
                            <div className="flex items-center gap-3 h-10 px-3 rounded-lg border bg-background">
                              <Switch
                                checked={!!(form as any).nao_reajustado}
                                onCheckedChange={(v) => {
                                  setForm({ ...form, nao_reajustado: v } as any);
                                  if (grupoEdit?.grupo) setConfirmGrupoNaoReaj(v);
                                }}
                              />
                              <span className="text-sm text-muted-foreground">
                                {(form as any).nao_reajustado ? "Sim — destacada em laranja no Financeiro" : "Não"}
                              </span>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label className="text-sm font-medium">Isento de reajuste</Label>
                            <div className="flex items-center gap-3 h-10 px-3 rounded-lg border bg-background">
                              <Switch
                                checked={!!(form as any).isento_reajuste}
                                onCheckedChange={(v) => setForm({ ...form, isento_reajuste: v } as any)}
                              />
                              <span className="text-sm text-muted-foreground">
                                {(form as any).isento_reajuste
                                  ? "Sim — não aparece em Reajustes nem é importado da operadora (ex.: permuta)"
                                  : "Não"}
                              </span>
                            </div>
                          </div>
                          <div className="space-y-2 sm:col-span-2">
                            <Label className="text-sm font-medium">Observação padrão (financeiro)</Label>
                            <Textarea
                              value={(form as any).observacao_padrao_financeiro ?? ""}
                              onChange={(e) =>
                                setForm({ ...form, observacao_padrao_financeiro: e.target.value } as any)
                              }
                              className="rounded-lg"
                              rows={2}
                            />
                          </div>
                        </div>
                      </div>
                    )}


                    {editingId && (
                      <div className="space-y-3 rounded-xl border bg-muted/30 p-4">
                        <GrupoFinanceiroSection empresaId={editingId} />
                      </div>
                    )}


                    <div className="space-y-3 rounded-xl border bg-muted/30 p-4">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-primary" />
                        <h3 className="text-sm font-semibold">Observações</h3>
                      </div>
                      <Textarea
                        value={form.observacoes ?? ""}
                        onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
                        className="rounded-lg bg-background"
                        rows={3}
                        placeholder="Notas internas sobre a empresa…"
                      />
                    </div>

                    {(editingId || draftEmpresaId) && (
                      <EmpresaAnexosImplantacao empresaId={(editingId || draftEmpresaId)!} contrato={form.codigo_contrato} required={(() => { if (!dataImplantacao) return false; const [y,m,d] = String(dataImplantacao).split("-").map(Number); if(!y||!m||!d) return false; const impl = new Date(y, m-1, d); const hoje = new Date(); hoje.setHours(0,0,0,0); return impl.getTime() >= hoje.getTime(); })()} />
                    )}

                    </div>

                    <div className="px-6 py-3 border-t bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80 flex justify-end gap-2">
                      <Button type="button" variant="outline" onClick={() => { setDialogOpen(false); resetForm(); }} className="rounded-lg">Cancelar</Button>
                      <Button type="submit" disabled={upsert.isPending} className="rounded-lg min-w-[120px]">{upsert.isPending ? "Salvando..." : (editingId ? "Salvar alterações" : "Cadastrar empresa")}</Button>
                    </div>
                  </form>

                </DialogContent>
              </Dialog>
            </div>
          )}

          {/* Restricted edit dialog - Executivo edits contato + executiva; Enfermeira edits somente contato */}
          {(isExecutivo || isEnfermeira) && (
            <Dialog open={dialogOpen && (isExecutivo || isEnfermeira)} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
              <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto rounded-xl">
                <DialogHeader><DialogTitle>{isEnfermeira ? "Editar Contato" : "Editar Informações"}</DialogTitle></DialogHeader>
                <form onSubmit={(e) => { e.preventDefault(); upsert.mutate(form); }} className="space-y-5">
                  <div className="grid gap-4">
                    <div className="space-y-2"><div className="flex items-center gap-2 flex-wrap"><Label className="text-sm font-medium">CNPJ</Label><SeloSituacaoCnpj situacao={situacaoConsultaCnpj} /></div><Input value={form.cnpj ?? ""} readOnly /><ConsultarCnpj key={editingId ?? "restrito"} cnpj={form.cnpj ?? ""} onAplicar={aplicarDadosCnpj} onDados={registrarSituacaoCnpj} /></div>
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Contato da Empresa</Label>
                      <Input value={(form as any).contato_empresa ?? ""} onChange={(e) => setForm({ ...form, contato_empresa: e.target.value } as any)} placeholder="Nome do contato" className="rounded-lg" />
                    </div>
                    <div className="space-y-2">
                      <EmpresaEnderecosFields value={enderecos} onChange={setEnderecos} />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Telefone da Empresa</Label>
                      <Input value={(form as any).telefone_empresa ?? ""} onChange={(e) => setForm({ ...form, telefone_empresa: e.target.value } as any)} placeholder="(92) 99999-9999" className="rounded-lg" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">E-mail da Empresa</Label>
                      <Input type="email" value={form.email_empresa ?? ""} onChange={(e) => setForm({ ...form, email_empresa: e.target.value })} className="rounded-lg" />
                    </div>
                    {isExecutivo && (
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Executiva Responsável</Label>
                        <Select
                          value={(form as any).executiva_user_id ?? ""}
                          onValueChange={(v) => setForm({ ...form, executiva_user_id: v || null } as any)}
                        >
                          <SelectTrigger className="rounded-lg"><SelectValue placeholder="Selecione a executiva" /></SelectTrigger>
                          <SelectContent>
                            {executivoUsers.map((u) => (
                              <SelectItem key={u.user_id} value={u.user_id}>
                                {u.display_name || u.username || u.user_id}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => { setDialogOpen(false); resetForm(); }} className="rounded-lg">Cancelar</Button>
                    <Button type="submit" disabled={upsert.isPending} className="rounded-lg">{upsert.isPending ? "Salvando..." : "Salvar"}</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        <Card className="rounded-2xl border-border/70 shadow-sm">
          <CardContent className="p-4 flex items-center gap-3 flex-wrap">
          <div className="relative max-w-sm flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Buscar por nome, código ou CNPJ..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 rounded-lg bg-muted/40 border-border/60 focus-visible:bg-background focus-visible:ring-2 focus-visible:ring-primary/20" />
          </div>
          <Select value={respFilter} onValueChange={setRespFilter}>
            <SelectTrigger className="rounded-lg w-[220px] bg-muted/40 border-border/60"><SelectValue placeholder="Resp. Contrato" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os responsáveis</SelectItem>
              {respOptions.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
            </SelectContent>
          </Select>
          <Popover open={corretoraBuscaAberta} onOpenChange={setCorretoraBuscaAberta}>
            <PopoverTrigger asChild>
              <Button type="button" variant="outline" role="combobox" aria-label="Filtrar por corretora" aria-expanded={corretoraBuscaAberta} className="rounded-lg w-[220px] justify-between bg-muted/40 border-border/60 font-normal">
                <span className="truncate">{corretoraFilter === "all" ? "Todas as corretoras" : corretoraFilter}</span>
                <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-[min(480px,calc(100vw-2rem))] p-0">
              <Command filter={(value, search, keywords) => {
                const normalizar = (texto: string) => texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
                return normalizar([value, ...(keywords ?? [])].join(" ")).includes(normalizar(search).trim()) ? 1 : 0;
              }}>
                <CommandInput placeholder="Buscar corretora por código ou nome..." aria-label="Buscar corretora por código ou nome" />
                <CommandList>
                  <CommandEmpty>Nenhuma corretora encontrada.</CommandEmpty>
                  <CommandGroup>
                    <CommandItem value="all" keywords={["Todas as corretoras"]} onSelect={() => { setCorretoraFilter("all"); setCorretoraBuscaAberta(false); }}>
                      <Check className={cn("mr-2 h-4 w-4 shrink-0", corretoraFilter === "all" ? "opacity-100" : "opacity-0")} />
                      Todas as corretoras
                    </CommandItem>
                    {corretoraOptions.map((c) => (
                      <CommandItem key={c} value={c} onSelect={() => { setCorretoraFilter(c); setCorretoraBuscaAberta(false); }}>
                        <Check className={cn("mr-2 h-4 w-4 shrink-0", corretoraFilter === c ? "opacity-100" : "opacity-0")} />
                        <span className="min-w-0 break-words">{c}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
          <Select value={executivaFilter} onValueChange={setExecutivaFilter}>
            <SelectTrigger className="rounded-lg w-[220px] bg-muted/40 border-border/60"><SelectValue placeholder="Executiva" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as executivas</SelectItem>
              {executivoUsers.map((u) => (
                <SelectItem key={u.user_id} value={u.user_id}>{u.display_name || u.username || u.user_id}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filtroSuspensao} onValueChange={(v) => setFiltroSuspensao(v as any)}>
            <SelectTrigger className="rounded-lg w-[170px] bg-muted/40 border-border/60"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos</SelectItem>
              <SelectItem value="ativos">Ativos</SelectItem>
              <SelectItem value="suspensos">Suspensos</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filtroPrioridade} onValueChange={(v) => setFiltroPrioridade(v as any)}>
            <SelectTrigger className="rounded-lg w-[200px] bg-muted/40 border-border/60"><SelectValue placeholder="Prioridade" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas (prioridade)</SelectItem>
              <SelectItem value="somente">⭐ Somente prioridade</SelectItem>
              <SelectItem value="ativas">Ativas (com prioridade)</SelectItem>
              <SelectItem value="concluidas">Concluídas</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant={filtroDivergenciaCnpj ? "default" : "outline"}
            size="sm"
            onClick={() => setFiltroDivergenciaCnpj((v) => !v)}
            className="rounded-lg"
            title="Mostra somente contratos com situação do CNPJ diferente de ativa, erro de consulta ou endereço divergente"
          >
            Divergências CNPJ
          </Button>
          {(respFilter !== "all" || corretoraFilter !== "all" || executivaFilter !== "all") && (
            <Button variant="ghost" size="sm" onClick={() => { setRespFilter("all"); setCorretoraFilter("all"); setExecutivaFilter("all"); }} className="rounded-lg">
              Limpar filtros
            </Button>
          )}
          <div className="ml-auto flex items-center gap-2">
            <div className="h-8 w-px bg-border/70 hidden md:block" />
            <Button

              variant="outline"
              onClick={exportarInativasExcel}
              className="rounded-lg"
              title="Exportar contratos inativados para Excel"
            >
              <FileSpreadsheet className="h-4 w-4 mr-2" />
              Relatório de Inativos
            </Button>
            <Button
              variant={showInativas ? "default" : "outline"}
              onClick={() => setShowInativas(!showInativas)}
              className="rounded-lg"
            >
              {showInativas ? "Ver Ativas" : "Ver Inativas"}
            </Button>
          </div>
          </CardContent>
        </Card>

        <div className="relative">
        <Card className="natal-empresas rounded-2xl border-border/70 shadow-sm overflow-hidden">
          <div className="natal-only natal-empresas-faixa" aria-hidden="true">
            {["esquerda", "direita"].map(canto => (
              <svg key={canto} className={`natal-empresas-ramo natal-empresas-ramo-${canto}`} viewBox="0 0 100 32" focusable="false">
                <path className="natal-periodo-fio" d="M3 24Q48 4 97 17" />
                <path className="natal-periodo-ramo" d="m13 20-7-10m16 7-4-11m14 8-1-11m12 9 3-10m8 10 7-9m4 10 10-8m1 11 11-7M18 18l-5 10m15-13-1 12m12-14 5 12m7-13 7 10m6-9 9 10m4-8 11 8" />
                <path className="natal-periodo-laco" d="M45 17Q26 4 29 21Q33 31 45 17Q63 3 62 20Q60 29 45 17M43 19l-5 11 8-4 7 4-6-11Z" />
                <circle className="natal-periodo-bola" cx="73" cy="21" r="4" /><circle className="natal-periodo-bola" cx="79" cy="16" r="3" />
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
          <CardContent className="p-0">
            <div ref={caixaTabela} className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40 border-b border-border/70">
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Nome</TableHead>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Cód. Contrato</TableHead>

                    <TableHead className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Resp. Contrato</TableHead>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Executiva</TableHead>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">CNPJ</TableHead>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground text-right">Vidas Ativas</TableHead>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Corretora</TableHead>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Classificação</TableHead>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Tipo de Movimentação</TableHead>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Período de Movimentação</TableHead>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Implantação</TableHead>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Venc. Fatura</TableHead>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Emissão Fatura</TableHead>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Status</TableHead>
                    <TableHead className="w-16 text-right text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                   {isLoading ? (
                      <TableRow><TableCell colSpan={15} className="text-center text-muted-foreground py-12">Carregando...</TableCell></TableRow>
                   ) : filtered.length === 0 ? (
                     <TableRow><TableCell colSpan={15} className="text-center text-muted-foreground py-12">{isExecutivo ? "Você não possui empresas vinculadas." : "Nenhuma empresa encontrada"}</TableCell></TableRow>
                   ) : (
                    filtered.map((e) => {
                      const suspenso = (e as any).contrato_suspenso;
                      const faixa = (e as any).contrato_faixa_etaria;
                      const temPrioridade = !!(e as any).prioridade_maxima_id;
                      return (
                        <TableRow
                          key={e.id}
                          className={cn(
                            "cursor-pointer transition-colors",
                            suspenso ? "bg-muted/50 hover:bg-muted/70" : "hover:bg-accent/50",
                            temPrioridade && "priority-row bg-red-500/5"
                          )}
                          onDoubleClick={() => setDetailEmpresa(e)}
                          title="Clique duas vezes para abrir os detalhes"
                        >
                          <TableCell className="font-medium align-top">

                            <div className="flex flex-col items-start gap-1">
                              <div className="flex items-start gap-2">
                                {suspenso && <Ban className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />}
                                <span className="break-words">{e.nome}</span>
                              </div>
                              {suspenso && (
                                <span
                                  className="inline-flex items-center gap-1 rounded-full border border-destructive/40 bg-destructive/10 px-2 py-0.5 text-[10px] font-medium text-destructive"
                                  title={`Motivo: ${(e as any).motivo_suspensao || "—"}`}
                                >
                                  Contrato suspenso
                                  {(e as any).data_suspensao && ` · desde ${formatDateBR((e as any).data_suspensao)}`}
                                </span>
                              )}
                              {(temPrioridade || faixa || (e as any).contrato_via_portal) && (
                                <div className="flex items-center gap-1 flex-wrap">
                                  {temPrioridade && <PrioridadeBadge variant="compact" intense={isPrioridadeAlertaIntenso(e as any)} />}
                                  {(e as any).contrato_via_portal && (
                                    <span
                                      className="inline-flex items-center gap-1 rounded-md border border-primary/30 bg-primary/10 px-2 py-1 text-xs font-medium text-primary"
                                      title="Movimentação realizada pelo portal"
                                    >
                                      <FileText className="h-3.5 w-3.5 shrink-0" />
                                      Contrato pelo Portal
                                    </span>
                                  )}
                                  {faixa && <Badge variant="outline" className="rounded-md text-[10px]">Faixa Etária</Badge>}
                                </div>
                              )}

                            </div>
                          </TableCell>
                          <TableCell className="text-muted-foreground">{e.codigo_contrato || "—"}</TableCell>
                          <TableCell>{getResponsavelName(e)}</TableCell>
                          <TableCell>{getExecutivaName(e)}</TableCell>
                          <TableCell className="text-muted-foreground font-mono text-xs">
                            <span className="inline-flex items-center gap-1.5">
                              {e.cnpj || "—"}
                              {e.cnpj && (() => {
                                const registro = situacaoPorEmpresa.get(e.id);
                                if (registro?.situacao) return <SeloSituacaoCnpj situacao={registro.situacao} />;
                                if (registro?.erro) return <span className="text-[10px] text-destructive" title={registro.erro}>erro na consulta</span>;
                                return <SituacaoCnpjLista cnpj={e.cnpj} />;
                              })()}
                            </span>
                          </TableCell>
                          <TableCell className="text-right font-medium tabular-nums">{((e as any).vidas ?? 0).toLocaleString("pt-BR")}</TableCell>
                          <TableCell className="text-muted-foreground">{e.operadora_plano || "—"}</TableCell>
                          <TableCell className="text-muted-foreground text-xs max-w-[220px]">
                            <span className="break-words whitespace-normal">{(e as any).classificacao || "—"}</span>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap items-center gap-1">
                              <Badge variant="outline" className="rounded-md">{e.tipo_movimentacao === "Diária" ? "Diário" : "Período"}</Badge>
                              {(e as any).contrato_via_portal && (
                                <Badge variant="outline" className="rounded-md border-primary/30 bg-primary/10 text-primary" title="Movimentação realizada pelo portal">
                                  Contrato pelo Portal
                                </Badge>
                              )}
                            </div>
                          </TableCell>

                          <TableCell>
                            {(e as any).tipo_contrato === "ADMINISTRADORA"
                              ? (e.data_corte ? `Dia ${String(e.data_corte).padStart(2, "0")}` : "—")
                              : e.tipo_movimentacao === "Diária"
                              ? `Corte: dia ${e.data_corte ?? "—"}`
                              : e.periodo_movimentacao || "—"}
                          </TableCell>
                          <TableCell className="text-muted-foreground">{formatDateBR(e.data_implantacao)}</TableCell>
                          <TableCell className="text-muted-foreground">{formatDay(e.data_vencimento_fatura)}</TableCell>
                          <TableCell className="text-muted-foreground">{formatDay(diaEmissaoMap[e.id] ?? e.data_emissao_fatura)}</TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-1">
                              <Badge
                                variant={e.status_empresa === "Ativa" ? "default" : "outline"}
                                className={
                                  e.status_empresa === "Ativa"
                                    ? "rounded-md w-fit"
                                    : "rounded-md w-fit border-red-500/50 bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/15"
                                }
                              >
                                {e.status_empresa ?? "Ativa"}
                              </Badge>
                              {(e as any).data_rescisao && (
                                <span
                                  className="inline-flex w-fit items-center gap-1.5 rounded-md border border-red-500/40 bg-red-500/10 px-2 py-0.5 text-[11px] font-semibold text-red-600 dark:text-red-400 whitespace-nowrap"
                                  title="Contrato cancelado"
                                >
                                  <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                                  Rescisão: {formatDateBR((e as any).data_rescisao)}
                                </span>
                              )}
                              {suspenso && (
                                <Badge variant="outline" className="rounded-md w-fit border-muted-foreground/40 text-muted-foreground">
                                  Suspenso
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center justify-end gap-0.5" onClick={(ev) => ev.stopPropagation()}>
                              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" title="Visualizar primeira mensalidade" aria-label={`Visualizar primeira mensalidade de ${e.nome}`} onClick={() => setConsultaPrimeiraEmpresa(e.id)}>
                                <Eye className="h-4 w-4" />
                              </Button>
                              {temPrioridade && (
                                <span title="Prioridade Máxima" className="text-red-600">
                                  <Star className="h-4 w-4 fill-current" />
                                </span>
                              )}
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" title="Ações">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-56">
                                  {canManagePrioridade && (
                                    <DropdownMenuItem
                                      onClick={() => setPrioridadeDialog({ open: true, empresa: e, mode: temPrioridade ? "remover" : "marcar" })}
                                      className={cn(temPrioridade && "text-red-600 focus:text-red-600")}
                                    >
                                      <Star className={cn("h-4 w-4", temPrioridade && "fill-current")} />
                                      {temPrioridade ? "Remover prioridade" : "Prioridade máxima"}
                                    </DropdownMenuItem>
                                  )}
                                  {temPrioridade && (
                                    <DropdownMenuItem onClick={() => setHistoricoPrioridade(e)}>
                                      <HistoryIcon className="h-4 w-4" />
                                      Histórico de prioridade
                                    </DropdownMenuItem>
                                  )}
                                  <DropdownMenuItem onClick={() => setHistoricoContrato(e)}>
                                    <HistoryIcon className="h-4 w-4" />
                                    Histórico do Contrato
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => setValoresEmpresa(e)}>
                                    <Wallet className="h-4 w-4" />
                                    Valores e faixa etária
                                  </DropdownMenuItem>
                                  {canEdit && (
                                    <DropdownMenuItem onClick={() => openEdit(e)}>
                                      <Pencil className="h-4 w-4" />
                                      Editar
                                    </DropdownMenuItem>
                                  )}
                                  {canFullEdit && (
                                    <>
                                      <DropdownMenuSeparator />
                                      <DropdownMenuItem
                                        onClick={() => setDeleteEmpresa(e)}
                                        className="text-destructive focus:text-destructive"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                        Excluir
                                      </DropdownMenuItem>
                                    </>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </TableCell>

                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
          <PrimeiraMensalidadeConsulta empresaId={consultaPrimeiraEmpresa} onClose={() => setConsultaPrimeiraEmpresa(null)} />
        </Card>
        <BarraRolagemHorizontal alvo={caixaTabela} className="rounded-b-2xl" />
        </div>




        {/* Confirmação de exclusão */}
        <AlertDialog open={!!deleteEmpresa} onOpenChange={(open) => { if (!open) setDeleteEmpresa(null); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir contrato?</AlertDialogTitle>
              <AlertDialogDescription>
                Tem certeza que deseja excluir <strong>{deleteEmpresa?.nome}</strong>? Esta ação não pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => { if (deleteEmpresa) deleteMutation.mutate(deleteEmpresa.id); setDeleteEmpresa(null); }}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Excluir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <AlertDialog
          open={confirmGrupoNaoReaj !== null}
          onOpenChange={(open) => { if (!open) setConfirmGrupoNaoReaj(null); }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {confirmGrupoNaoReaj ? "Aplicar \"Não reajustado\" para todos do grupo?" : "Desmarcar \"Não reajustado\" para todos do grupo?"}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {grupoEdit?.grupo
                  ? `O grupo ${grupoEdit.grupo.nome_grupo} tem ${grupoEdit.contratos.length} contratos. Aplicar para todos do grupo ou apenas para esta empresa?`
                  : ""}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel
                onClick={() => {
                  setNaoReajGrupo(false);
                  setConfirmGrupoNaoReaj(null);
                }}
              >
                Somente esta empresa
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  setNaoReajGrupo(!!confirmGrupoNaoReaj);
                  setConfirmGrupoNaoReaj(null);
                }}
              >
                Sim, para todos do grupo
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>


        <HistoricoContratoSheet empresa={historicoContrato} onOpenChange={(o) => { if (!o) setHistoricoContrato(null); }} />

        {/* Detail Modal */}
        <Dialog open={!!detailEmpresa} onOpenChange={(open) => { if (!open) { setDetailEmpresa(null); setShowRescisaoInput(false); setRescisaoDate(""); } }}>
          <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl p-0">
            <DialogHeader className="sr-only">
              <DialogTitle>Detalhes da Empresa</DialogTitle>
              <DialogDescription>Informações completas da empresa cadastrada.</DialogDescription>
            </DialogHeader>
            {detailEmpresa && (
              <div>
                {/* Hero header */}
                <div className="px-6 pt-6 pb-5 border-b bg-gradient-to-br from-primary/10 via-primary/5 to-transparent">
                  <div className="flex items-start gap-4">
                    <div className="h-12 w-12 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
                      <Building2 className="h-6 w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] uppercase tracking-widest text-muted-foreground font-medium">Detalhes da Empresa</p>
                      <h2 className="text-xl font-semibold leading-tight mt-0.5 break-words">{detailEmpresa.nome || "—"}</h2>
                      <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-muted-foreground">
                        {detailEmpresa.codigo_contrato && (
                          <span className="inline-flex items-center gap-1"><FileText className="h-3.5 w-3.5" />Contrato {detailEmpresa.codigo_contrato}</span>
                        )}
                        {detailEmpresa.cnpj && (
                          <>
                            <span className="opacity-40">•</span>
                            <span className="font-mono">{detailEmpresa.cnpj}</span>
                          </>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        <Badge variant={detailEmpresa.status_empresa === "Ativa" ? "default" : "secondary"} className="rounded-md">
                          {detailEmpresa.status_empresa ?? "Ativa"}
                        </Badge>
                        {(detailEmpresa as any).contrato_via_portal && (
                          <Badge variant="outline" className="rounded-md border-primary/30 bg-primary/10 text-primary">Contrato pelo Portal</Badge>
                        )}
                        {(detailEmpresa as any).contrato_faixa_etaria && (
                          <Badge variant="outline" className="rounded-md">Faixa Etária</Badge>
                        )}

                        {(detailEmpresa as any).contrato_suspenso && (
                          <Badge variant="destructive" className="rounded-md gap-1"><Ban className="h-3 w-3" />Suspenso</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-6 py-5 space-y-6">
                  {(detailEmpresa as any).contrato_suspenso && (
                    <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                      <div className="flex items-center gap-2 text-destructive">
                        <Ban className="h-4 w-4" />
                        <span className="text-sm font-semibold">Suspenso desde {formatDateBR((detailEmpresa as any).data_suspensao)}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 ml-6">Motivo: {(detailEmpresa as any).motivo_suspensao || "—"}</p>
                    </div>
                  )}

                  {(detailEmpresa as any).prioridade_maxima_id && (
                    <PrioridadeInfoCard empresaId={detailEmpresa.id} />
                  )}

                  {/* Contrato */}
                  <section>
                    <h3 className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">
                      <FileText className="h-3.5 w-3.5" /> Contrato
                    </h3>
                    <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-3 border rounded-lg p-4 bg-card">
                      <DetailRow label="Operadora / Corretora" value={detailEmpresa.operadora_plano} />
                      <DetailRow label="Classificação" value={(detailEmpresa as any).classificacao} />
                      <DetailRow label="Plano Enfermaria" value={nomeProduto((detailEmpresa as any).produto_enfermaria_codigo)} />
                      <DetailRow label="Plano Apartamento" value={nomeProduto((detailEmpresa as any).produto_apartamento_codigo)} />
                      <DetailRow label="Grupo de Contrato" value={(detailEmpresa as any).grupo_contrato} />
                      <DetailRow label="Tipo de Movimentação" value={detailEmpresa.tipo_movimentacao === "Diária" ? "Diário" : "Período"} />
                      <DetailRow label="Período de Movimentação" value={detailEmpresa.periodo_movimentacao} />
                      <DetailRow label="Data de Implantação" value={formatDateBR(detailEmpresa.data_implantacao)} />
                      <DetailRow label="Data de Corte" value={detailEmpresa.data_corte ? `Dia ${detailEmpresa.data_corte}` : null} />
                      <DetailRow label="Prazo (sem carência)" value={(detailEmpresa as any).prazo} />
                      <DetailRow label="Movimentação via Portal" value={(detailEmpresa as any).contrato_via_portal ? "Sim" : "Não"} />

                      <DetailRow
                        label="Valor Enfermaria"
                        value={
                          (detailEmpresa as any).valor_enfermaria_centavos != null
                            ? ((detailEmpresa as any).valor_enfermaria_centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
                            : null
                        }
                      />
                      <DetailRow
                        label="Valor Apartamento"
                        value={
                          (detailEmpresa as any).valor_apartamento_centavos != null
                            ? ((detailEmpresa as any).valor_apartamento_centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
                            : null
                        }
                      />
                      {detailEmpresa.status_empresa === "Inativa" && (
                        <DetailRow label="Data de Rescisão" value={formatDateBR((detailEmpresa as any).data_rescisao)} />
                      )}
                    </dl>
                  </section>

                  <EmpresaRelatoriosAtualizados
                    key={`relatorios-${detailEmpresa.id}`}
                    contrato={detailEmpresa.codigo_contrato}
                  />

                  <EmpresaAnexosImplantacao
                    key={detailEmpresa.id}
                    empresaId={detailEmpresa.id}
                    contrato={detailEmpresa.codigo_contrato}
                    readOnly
                    required={false}
                  />

                  {/* Financeiro */}
                  <section>
                    <h3 className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">
                      <Wallet className="h-3.5 w-3.5" /> Faturamento
                    </h3>
                    <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-3 border rounded-lg p-4 bg-card">
                      <DetailRow label="Emissão da Fatura" value={formatDay(diaEmissaoMap[detailEmpresa.id] ?? detailEmpresa.data_emissao_fatura)} />
                      <DetailRow label="Data de Vencimento" value={formatDay(detailEmpresa.data_vencimento_fatura)} />
                      <DetailRow label="Plano Enfermaria" value={nomeProduto((detailEmpresa as any).produto_enfermaria_codigo)} />
                      <DetailRow label="Plano Apartamento" value={nomeProduto((detailEmpresa as any).produto_apartamento_codigo)} />
                      {(() => {
                        const porFaixa = Boolean((detailEmpresa as any).contrato_faixa_etaria);
                        const fe = (detailEmpresa as any).faixas_etarias as
                          | { enfermaria?: FaixaEtariaValor[]; apartamento?: FaixaEtariaValor[] }
                          | null;
                        const enf = (detailEmpresa as any).valor_enfermaria_centavos != null
                          ? formatCentavosBRL((detailEmpresa as any).valor_enfermaria_centavos)
                          : null;
                        const apt = (detailEmpresa as any).valor_apartamento_centavos != null
                          ? formatCentavosBRL((detailEmpresa as any).valor_apartamento_centavos)
                          : null;
                        return (
                          <>
                            <FaixaValorDetail
                              label="Valor Enfermaria"
                              porFaixa={porFaixa}
                              faixas={porFaixa ? fe?.enfermaria : null}
                              valorAlternativo={enf}
                            />
                            <FaixaValorDetail
                              label="Valor Apartamento"
                              porFaixa={porFaixa}
                              faixas={porFaixa ? fe?.apartamento : null}
                              valorAlternativo={apt}
                            />
                          </>
                        );
                      })()}
                      <EmpresaBeneficiariosAcomodacao
                        key={`beneficiarios-${detailEmpresa.id}`}
                        contrato={detailEmpresa.codigo_contrato}
                        enfermaria={nomeProduto((detailEmpresa as any).produto_enfermaria_codigo)}
                        apartamento={nomeProduto((detailEmpresa as any).produto_apartamento_codigo)}
                      />
                    </dl>
                  </section>

                  {/* Contato */}
                  <section>
                    <h3 className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">
                      <Mail className="h-3.5 w-3.5" /> Contato
                    </h3>
                    <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-3 border rounded-lg p-4 bg-card">
                      <DetailRow label="E-mail" value={detailEmpresa.email_empresa} />
                      <DetailRow label="Telefone" value={(detailEmpresa as any).telefone_empresa} />
                      <DetailRow label="Contato" value={(detailEmpresa as any).contato_empresa} />
                      <EmpresaEnderecosConsulta key={detailEmpresa.id} value={carregarEnderecos(detailEmpresa.endereco, detailEmpresa.enderecos)} />
                    </dl>
                  </section>

                  {/* Responsáveis */}
                  <section>
                    <h3 className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">
                      <Users className="h-3.5 w-3.5" /> Responsáveis
                    </h3>
                    <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-3 border rounded-lg p-4 bg-card">
                      <DetailRow label="Responsável pelo Contrato" value={getResponsavelName(detailEmpresa)} />
                      <DetailRow label="Executiva Responsável" value={getExecutivaName(detailEmpresa)} />
                    </dl>
                  </section>

                  {/* Observações + meta */}
                  {(detailEmpresa.observacoes || detailEmpresa.created_at || detailEmpresa.updated_at) && (
                    <section>
                      <h3 className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">
                        <Clock className="h-3.5 w-3.5" /> Outras informações
                      </h3>
                      <div className="border rounded-lg p-4 bg-card space-y-3">
                        {detailEmpresa.observacoes && (
                          <div>
                            <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">Observações</p>
                            <p className="text-sm mt-1 whitespace-pre-wrap">{detailEmpresa.observacoes}</p>
                          </div>
                        )}
                        <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-3 pt-1 border-t">
                          <DetailRow label="Criado em" value={formatDateBR(detailEmpresa.created_at)} />
                          <DetailRow label="Última atualização" value={
                            (detailEmpresa as any).ultima_alteracao_em
                              ? `${formatDateBR((detailEmpresa as any).ultima_alteracao_em)} ${new Date((detailEmpresa as any).ultima_alteracao_em).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`
                              : formatDateBR(detailEmpresa.updated_at)
                          } />
                          <DetailRow label="Alterado por" value={(detailEmpresa as any).ultima_alteracao_nome || "—"} />
                        </dl>

                      </div>
                    </section>
                  )}
                </div>
              </div>
            )}
            {(isComum || isAdmin) && detailEmpresa && detailEmpresa.status_empresa === "Ativa" && showRescisaoInput && (
              <div className="border rounded-xl p-4 space-y-3 bg-accent/30">
                <Label className="text-sm font-medium">Data de Rescisão do Contrato *</Label>
                <Input
                  type="date"
                  value={rescisaoDate}
                  onChange={(e) => setRescisaoDate(e.target.value)}
                  required
                  className="rounded-lg"
                />
              </div>
            )}

            <DialogFooter className="flex-col sm:flex-row gap-2 px-6 py-4 border-t bg-background sticky bottom-0">
              {(isComum || isAdmin) && detailEmpresa && (
                <>
                  {detailEmpresa.status_empresa === "Ativa" ? (
                    showRescisaoInput ? (
                      <div className="flex gap-2">
                        <Button variant="outline" onClick={() => { setShowRescisaoInput(false); setRescisaoDate(""); }} className="rounded-lg">Cancelar</Button>
                        <Button
                          variant="destructive"
                          className="rounded-lg"
                          disabled={toggleStatusMutation.isPending || !rescisaoDate}
                          onClick={() => {
                            if (!rescisaoDate) {
                              toast({ title: "Informe a data de rescisão", variant: "destructive" });
                              return;
                            }
                            toggleStatusMutation.mutate({ id: detailEmpresa.id, newStatus: "Inativa", dataRescisao: rescisaoDate });
                            setShowRescisaoInput(false);
                            setRescisaoDate("");
                          }}
                        >
                          {toggleStatusMutation.isPending ? "Atualizando..." : "Confirmar Inativação"}
                        </Button>
                      </div>
                    ) : (
                      <Button variant="destructive" onClick={() => setShowRescisaoInput(true)} className="rounded-lg">Inativar Contrato</Button>
                    )
                  ) : (
                    <Button
                      variant="default"
                      className="rounded-lg"
                      disabled={toggleStatusMutation.isPending}
                      onClick={() => toggleStatusMutation.mutate({ id: detailEmpresa.id, newStatus: "Ativa", dataRescisao: null })}
                    >
                      {toggleStatusMutation.isPending ? "Atualizando..." : "Reativar Contrato"}
                    </Button>
                  )}
                </>
              )}
              {isComumLike && detailEmpresa && (
                <Button
                  variant={(detailEmpresa as any).contrato_suspenso ? "default" : "secondary"}
                  className="rounded-lg gap-2"
                  onClick={() => setSuspensaoEmpresa(detailEmpresa)}
                >
                  <Ban className="h-4 w-4" />
                  {(detailEmpresa as any).contrato_suspenso ? "Reativar / Histórico" : "Suspender Contrato"}
                </Button>
              )}
              {detailEmpresa && (
                <Button variant="outline" className="rounded-lg gap-2" onClick={() => setHistoricoContrato(detailEmpresa)}>
                  <HistoryIcon className="h-4 w-4" />
                  Histórico
                </Button>
              )}
              {isEnfermeira && detailEmpresa && (
                <Button
                  variant="default"
                  className="rounded-lg gap-2"
                  onClick={() => { const emp = detailEmpresa; setDetailEmpresa(null); openEdit(emp); }}
                >
                  <Pencil className="h-4 w-4" />
                  Editar Contato
                </Button>
              )}
              <Button variant="outline" onClick={() => { setDetailEmpresa(null); setShowRescisaoInput(false); setRescisaoDate(""); }} className="rounded-lg">Fechar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <SuspensaoDialog
          open={!!suspensaoEmpresa}
          onOpenChange={(open) => { if (!open) setSuspensaoEmpresa(null); }}
          empresa={suspensaoEmpresa as any}
        />

        <ValoresFaixaEtariaDialog
          empresa={valoresEmpresa}
          open={!!valoresEmpresa}
          onOpenChange={(open) => { if (!open) setValoresEmpresa(null); }}
        />

        <ImportarValoresIniciaisDialog
          open={importValoresOpen}
          onOpenChange={setImportValoresOpen}
        />

        <RecalcularVidasDialog
          open={recalcVidasOpen}
          onOpenChange={setRecalcVidasOpen}
        />

        <AtualizarValoresOperadoraDialog
          open={atualizarValoresOpen}
          onOpenChange={setAtualizarValoresOpen}
          empresas={empresas as any}
        />

        <PrioridadeDialog
          open={prioridadeDialog.open}
          onOpenChange={(o) => setPrioridadeDialog((s) => ({ ...s, open: o }))}
          empresaId={prioridadeDialog.empresa?.id ?? null}
          empresaNome={prioridadeDialog.empresa?.nome}
          mode={prioridadeDialog.mode}
        />
        <PrioridadeHistoricoDialog
          open={!!historicoPrioridade}
          onOpenChange={(o) => { if (!o) setHistoricoPrioridade(null); }}
          empresaId={historicoPrioridade?.id ?? null}
          empresaNome={historicoPrioridade?.nome}
        />

      </div>
    </>
  );
}
