import type { Tables } from "@/integrations/supabase/types";

export type FinanceiroMovimentacao = Tables<"financeiro_movimentacoes">;
export type Cobranca = Tables<"cobrancas">;
export type AnexoFinanceiro = Tables<"anexos_financeiro">;

export const PERIODOS_FIN = ["01-05", "05-10", "10-15", "15-20", "20-25", "25-30"] as const;

/** Tipos de cobrança usados exclusivamente no setor Financeiro */
export const TIPOS_FINANCEIRO = [
  "NÃO-PRORATA",
  "NÃO-PRORATA/COPAR",
  "INCLUSÃO",
  "INCLUSÃO/EXCLUSÃO",
  "INCLUSÃO/EXCLUSÃO/COPAR",
  "TAXA ADESÃO",
] as const;
export type TipoFinanceiro = (typeof TIPOS_FINANCEIRO)[number];

export type StatusFinanceiro =
  | "Nota emitida"
  | "Faturado"
  | "Aguardando validação"
  | "Aguardando faturamento"
  | "Enviada"
  | "Em faturamento"
  | "Aguardando nota"
  | "Pendente"
  | "Fora do prazo";

/** Detecta se um anexo é PDF (por mime_type ou extensão do nome). */
export function isPdfAnexo(a: { mime_type?: string | null; nome_arquivo?: string | null }): boolean {
  const mime = (a.mime_type || "").toLowerCase();
  const nome = (a.nome_arquivo || "").toLowerCase();
  return mime.includes("pdf") || nome.endsWith(".pdf");
}

/** Detecta se um anexo é XLS/XLSX/CSV (planilha). */
export function isXlsAnexo(a: { mime_type?: string | null; nome_arquivo?: string | null }): boolean {
  const mime = (a.mime_type || "").toLowerCase();
  const nome = (a.nome_arquivo || "").toLowerCase();
  return (
    mime.includes("spreadsheet") ||
    mime.includes("excel") ||
    mime === "text/csv" ||
    nome.endsWith(".xlsx") ||
    nome.endsWith(".xlsm") ||
    nome.endsWith(".xls") ||
    nome.endsWith(".csv")
  );
}

/**
 * Anexos de Reajuste / Cobrança Retroativa são documentos complementares e
 * NÃO representam envio de faturamento — portanto não alteram o status.
 */
export function anexoAlteraStatus(a: {
  origem?: string | null;
  nome_arquivo?: string | null;
}): boolean {
  const origem = (a.origem || "normal").toLowerCase();
  return origem !== "retroativo" && origem !== "reajuste" && anexoEntraAnalise(a);
}

/** Todos os anexos entram na análise; use `selecionarAnexosAnalise` para não contar em dobro o original e o relatório do cliente. */
export function anexoEntraAnalise(_a: { origem?: string | null }): boolean {
  return true;
}

/** Quando existe relatório do cliente gerado, ele substitui na análise o Excel de mensalidade que o originou. */
export function selecionarAnexosAnalise<T extends { id?: string | null; relatorio_fonte_id?: string | null }>(anexos: T[]): T[] {
  const fontes = new Set(anexos.map((a) => a.relatorio_fonte_id).filter(Boolean));
  return anexos.filter((a) => !(a.id && fontes.has(a.id)));
}

/* ─────────────────────────────────────────────────────────────
 * Grupo Financeiro — anexos compartilhados
 * ────────────────────────────────────────────────────────── */

export interface MovGrupoKey {
  id: string;
  empresa_id: string;
  mes_referencia: string | null;
  periodo: string | null;
}

/** Notas recebidas da Central de NFS-e pertencem a um único pagador e nunca são replicadas no grupo. */
export function anexoCompartilhavelNoGrupo(a: { origem?: string | null }): boolean {
  return (a.origem ?? "").toLowerCase() !== "central_nfse";
}

/**
 * Replica os anexos entre contratos do mesmo Grupo Financeiro (mesma
 * competência + período), igual à aba Faturamento. Sem isso, contratos
 * do grupo cujo anexo foi enviado por outro contrato aparecem como
 * "Aguardando nota" indevidamente.
 */
export function expandirAnexosPorGrupo<A extends { financeiro_movimentacao_id: string }>(
  movs: MovGrupoKey[],
  anexos: A[],
  empresaGrupo: Map<string, string>,
): Map<string, A[]> {
  const map = new Map<string, A[]>();
  const push = (movId: string, a: A) => {
    const list = map.get(movId) ?? [];
    if (!list.includes(a)) list.push(a);
    map.set(movId, list);
  };
  anexos.forEach((a) => push(a.financeiro_movimentacao_id, a));

  if (empresaGrupo.size === 0) return map;

  const movMeta = new Map(movs.map((m) => [m.id, m]));
  const porGrupoPeriodo = new Map<string, A[]>();
  anexos.forEach((a) => {
    if (!anexoCompartilhavelNoGrupo(a as { origem?: string | null })) return;
    const meta = movMeta.get(a.financeiro_movimentacao_id);
    const grupoId = meta ? empresaGrupo.get(meta.empresa_id) : undefined;
    if (!meta || !grupoId) return;
    const key = `${grupoId}|${meta.mes_referencia}|${meta.periodo}`;
    const list = porGrupoPeriodo.get(key) ?? [];
    list.push(a);
    porGrupoPeriodo.set(key, list);
  });

  movs.forEach((m) => {
    const grupoId = empresaGrupo.get(m.empresa_id);
    if (!grupoId) return;
    (porGrupoPeriodo.get(`${grupoId}|${m.mes_referencia}|${m.periodo}`) ?? []).forEach((a) => {
      if (a.financeiro_movimentacao_id === m.id) return;
      push(m.id, a);
    });
  });

  return map;
}

/** Busca o mapa empresa_id → grupo_id dos Grupos Financeiros ativos. */
export async function fetchEmpresaGrupoMap(
  client: { from: (t: string) => any },
): Promise<Map<string, string>> {
  const { data } = await client
    .from("grupos_financeiros_contratos")
    .select("empresa_id, grupo_id")
    .eq("ativo", true);
  return new Map<string, string>((data ?? []).map((r: any) => [r.empresa_id, r.grupo_id]));
}



/**
 * Calcula o status financeiro de uma movimentação (NÃO persistido no banco).
 * Prioridade (do mais alto para o mais baixo):
 * 1. **Enviada** — `data_envio_nota` preenchida (estágio final do Financeiro)
 * 2. **Nota emitida** — existe ao menos um anexo PDF
 * 3. **Aguardando validação** — empresa exige PO/PC e há anexo XLS/planilha (e nenhum PDF)
 * 3b. **Aguardando faturamento** — empresa configurada (aguarda_faturamento_excel) com XLS anexado (e nenhum PDF); não exige PO/PC
 * 4. **Faturado** — existe ao menos um anexo XLS/planilha (e nenhum PDF)
 * 5. **Em faturamento** — usuário iniciou o faturamento (faturamento_iniciado_em)
 * 6. **Fora do prazo** — `dentro_prazo === false` e sem anexo/nota
 * 7. **Aguardando nota** — operacional já enviou ao financeiro mas ainda sem anexo/nota
 * 8. **Pendente** — nada ainda
 */
export function calcularStatusFinanceiro(
  mov: Pick<FinanceiroMovimentacao, "data_envio_nota" | "dentro_prazo"> & {
    faturamento_iniciado_em?: string | null;
  },
  envioOperacionalFeito: boolean,
  anexos: Array<{ mime_type?: string | null; nome_arquivo?: string | null; origem?: string | null }> = [],
  exigePoPc: boolean = false,
  aguardaFaturamentoExcel: boolean = false,
): StatusFinanceiro {
  if (mov.data_envio_nota) return "Enviada";
  const anexosStatus = anexos.filter(anexoAlteraStatus);
  const temPdf = anexosStatus.some(isPdfAnexo);
  if (temPdf) return "Nota emitida";
  const temXls = anexosStatus.some(isXlsAnexo);
  if (temXls && aguardaFaturamentoExcel) return "Aguardando faturamento";
  if (temXls) return exigePoPc ? "Aguardando validação" : "Faturado";

  if (mov.faturamento_iniciado_em) return "Em faturamento";
  if (mov.dentro_prazo === false) return "Fora do prazo";
  if (envioOperacionalFeito) return "Aguardando nota";
  return "Pendente";
}

/**
 * Conta CONTRATOS (não linhas) em um status. A mesma empresa pode ter mais de
 * uma movimentação na competência; sem código de contrato, cada empresa conta
 * individualmente. Usado nos indicadores "Em faturamento" e "Faturado".
 */
export function contarContratosPorStatus<
  R extends { status: StatusFinanceiro; empresa_id: string; empresa_codigo?: string | null },
>(rows: R[], status: StatusFinanceiro): number {
  const contratos = new Set<string>();
  rows.forEach((r) => {
    if (r.status !== status) return;
    contratos.add(r.empresa_codigo?.trim() || `__sem__${r.empresa_id}`);
  });
  return contratos.size;
}

/** Mesma base de pagadores do total, sem repetir movimentações da empresa no mesmo status. */
export function contarPagadoresPorStatus(
  rows: Array<{ empresa_id: string; empresa_cnpj?: string | null; status: StatusFinanceiro; mes_referencia?: string | null }>,
  pagadores: Record<string, Array<{ ativo: boolean; cnpj?: string | null; inativo_a_partir_de?: string | null }>>,
  mes: string,
  statuses: StatusFinanceiro[],
): number {
  const vistos = new Set<string>();
  const digits = (s?: string | null) => (s ?? "").replace(/\D/g, "");
  let total = 0;
  rows.forEach((r) => {
    if (!statuses.includes(r.status) || vistos.has(r.empresa_id)) return;
    vistos.add(r.empresa_id);
    const competencia = r.mes_referencia ?? mes;
    const lista = (pagadores[r.empresa_id] ?? []).filter(
      (p) => p.ativo && (!p.inativo_a_partir_de || competencia < p.inativo_a_partir_de),
    );
    const cnpjMae = digits(r.empresa_cnpj);
    const incluiMae = !!cnpjMae && !lista.some((p) => digits(p.cnpj) === cnpjMae);
    total += lista.length === 0 ? 1 : lista.length + (incluiMae ? 1 : 0);
  });
  return total;
}

export function deveExibirAutorFaturamento(status: StatusFinanceiro): boolean {
  return ["Em faturamento", "Faturado", "Aguardando validação", "Nota emitida", "Enviada"].includes(status);
}

export function statusFinanceiroColor(status: StatusFinanceiro): string {
  switch (status) {
    case "Nota emitida":
      return "bg-success text-success-foreground";
    case "Faturado":
      return "bg-info text-info-foreground";
    case "Aguardando validação":
      return "bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300 border border-purple-300/60 dark:border-purple-400/30";
    case "Aguardando faturamento":
      return "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 border border-amber-300/60 dark:border-amber-400/30";
    case "Enviada":
      return "bg-success/80 text-success-foreground";
    case "Em faturamento":
      return "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300 border border-blue-300/60 dark:border-blue-400/30";
    case "Aguardando nota":
      return "bg-warning text-warning-foreground";
    case "Fora do prazo":
      return "bg-destructive text-destructive-foreground";
    case "Pendente":
    default:
      return "bg-muted text-muted-foreground";
  }
}


export function getCurrentMesReferencia(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

/** Rótulo de exibição para o setor Financeiro (renomeia "Aguardando nota" → "Aguardando Emissão"). */
export function labelStatusFinanceiro(status: StatusFinanceiro): string {
  return status === "Aguardando nota" ? "Aguardando Emissão" : status;
}

export function formatMesReferencia(mes: string): string {
  const [year, month] = mes.split("-");
  const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  return `${months[parseInt(month) - 1]}/${year}`;
}

export function buildStoragePath(
  empresaId: string,
  movimentacaoId: string,
  fileName: string,
): string {
  const ext = fileName.includes(".") ? fileName.split(".").pop() : "bin";
  const uuid = crypto.randomUUID();
  return `${empresaId}/${movimentacaoId}/${uuid}.${ext}`;
}

export const ACCEPTED_FILE_TYPES = ".pdf,.xlsx,.xlsm,.xls,.csv";
export const ACCEPTED_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel.sheet.macroEnabled.12",
  "application/vnd.ms-excel",
  "text/csv",
];

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/* ─────────────────────────────────────────────────────────────
 * Controle de prazo do Financeiro (24h / 48h / regra dia 01)
 * ────────────────────────────────────────────────────────── */

export type PrazoCategoria = "Dentro do prazo" | "Fora do prazo" | "Em andamento" | "Sem base";

export interface CalcPrazoInput {
  aguardando_nota_em: string | null | undefined;
  data_envio_nota: string | null | undefined;
  dia_emissao: number | null | undefined;
}

export interface CalcPrazoResult {
  categoria: PrazoCategoria;
  inicio: Date | null;
  limite: Date | null;
  janelaHoras: 24 | 48 | null;
}

/**
 * Calcula prazo do Financeiro para uma movimentação:
 * - Início = aguardando_nota_em; se dia_emissao=1, início = 1º do mês seguinte (00:00 local).
 * - Janela: 48h se início.getDate() <= 10; 24h se >= 11.
 * - Compara com data_envio_nota (ou agora se ainda pendente).
 */
export function calcularPrazoFinanceiro(input: CalcPrazoInput): CalcPrazoResult {
  if (!input.aguardando_nota_em) {
    return { categoria: "Sem base", inicio: null, limite: null, janelaHoras: null };
  }

  const base = new Date(input.aguardando_nota_em);
  if (isNaN(base.getTime())) {
    return { categoria: "Sem base", inicio: null, limite: null, janelaHoras: null };
  }

  let inicio: Date;
  if (input.dia_emissao === 1) {
    // Primeiro dia do mês seguinte ao "aguardando", 00:00 local
    inicio = new Date(base.getFullYear(), base.getMonth() + 1, 1, 0, 0, 0, 0);
  } else {
    inicio = base;
  }

  const janelaHoras: 24 | 48 = inicio.getDate() <= 10 ? 48 : 24;
  const limite = new Date(inicio.getTime() + janelaHoras * 60 * 60 * 1000);

  // Data de envio (parse local YYYY-MM-DD → fim do dia para ser justo)
  let envio: Date | null = null;
  if (input.data_envio_nota) {
    const m = input.data_envio_nota.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) {
      envio = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59, 59, 999);
    } else {
      const d = new Date(input.data_envio_nota);
      envio = isNaN(d.getTime()) ? null : d;
    }
  }

  const agora = new Date();

  if (envio) {
    return {
      categoria: envio.getTime() <= limite.getTime() ? "Dentro do prazo" : "Fora do prazo",
      inicio,
      limite,
      janelaHoras,
    };
  }

  // Sem envio ainda
  if (agora.getTime() > limite.getTime()) {
    return { categoria: "Fora do prazo", inicio, limite, janelaHoras };
  }
  return { categoria: "Em andamento", inicio, limite, janelaHoras };
}

/** Lista os meses dos últimos 12 + próximos 3 para o filtro */
export function getMesesOptions(): string[] {
  const now = new Date();
  const meses: string[] = [];
  for (let i = -3; i <= 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    meses.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return meses;
}

/**
 * Calcula o dia de emissão padrão a partir do período (último dia + 2).
 * Aplica somente aos períodos 01-05, 05-10, 10-15 e 15-20.
 * Para 20-25 e 25-30 retorna null (mantém comportamento manual atual).
 */
export function calcularDiaEmissaoPadrao(periodo: string | null | undefined): number | null {
  if (!periodo) return null;
  const map: Record<string, number> = {
    "01-05": 7,
    "05-10": 12,
    "10-15": 17,
    "15-20": 22,
  };
  return map[periodo] ?? null;
}

/* ─────────────────────────────────────────────────────────────
 * Contratos pendentes — vencimento do período
 * ────────────────────────────────────────────────────────── */

/** Último dia de cada janela de movimentação. */
const FIM_PERIODO: Record<string, number> = {
  "01-05": 5,
  "05-10": 10,
  "10-15": 15,
  "15-20": 20,
  "20-25": 25,
  "25-30": 30,
};

/**
 * Um contrato só é "pendente" quando o período de movimentação já venceu
 * há mais de 1 dia (ex.: período 01-05 → pendente a partir do dia 07).
 * Competências anteriores ao mês vigente já estão totalmente vencidas.
 */
export function periodoVencido(
  mesReferencia: string | null | undefined,
  periodo: string | null | undefined,
  hoje: Date = new Date(),
): boolean {
  if (!mesReferencia) return false;
  const m = mesReferencia.match(/^(\d{4})-(\d{2})$/);
  if (!m) return false;
  const ano = Number(m[1]);
  const mes = Number(m[2]);

  const anoAtual = hoje.getFullYear();
  const mesAtual = hoje.getMonth() + 1;

  // Competência futura → nada vencido
  if (ano > anoAtual || (ano === anoAtual && mes > mesAtual)) return false;
  // Competência passada → tudo vencido
  if (ano < anoAtual || mes < mesAtual) return true;

  const fim = FIM_PERIODO[periodo ?? ""] ?? null;
  if (fim === null) return false;
  // "Ultrapassou 1 dia" do fim do período → dia >= fim + 2
  return hoje.getDate() >= fim + 2;
}

/* ─────────────────────────────────────────────────────────────
 * Situação do prazo a partir da DATA DE EMISSÃO (contratos pendentes)
 * ────────────────────────────────────────────────────────── */

export interface SituacaoEmissaoResult {
  /** true = já passou do limite de emissão */
  atrasado: boolean;
  /** Data limite calculada (null quando não há base) */
  limite: Date | null;
  /** Dias completos de atraso (0 quando no prazo) */
  diasAtraso: number;
  janelaHoras: 24 | 48 | null;
}

/**
 * Regra da data de emissão aplicada à competência:
 * - Emissão = dia_emissao dentro do mês da competência; se dia_emissao = 1,
 *   a emissão ocorre no dia 1º do mês SEGUINTE à competência (mesma regra do Financeiro).
 * - Janela: 48h quando a emissão cai até o dia 10; 24h a partir do dia 11.
 * - Atrasado quando "agora" já passou do limite.
 */
export function situacaoPrazoEmissao(
  mesReferencia: string | null | undefined,
  diaEmissao: number | null | undefined,
  hoje: Date = new Date(),
): SituacaoEmissaoResult {
  const m = (mesReferencia ?? "").match(/^(\d{4})-(\d{2})$/);
  if (!m || !diaEmissao) {
    return { atrasado: false, limite: null, diasAtraso: 0, janelaHoras: null };
  }
  const ano = Number(m[1]);
  const mes0 = Number(m[2]) - 1;

  const base =
    diaEmissao === 1
      ? new Date(ano, mes0 + 1, 1, 0, 0, 0, 0)
      : (() => {
          const ultimoDia = new Date(ano, mes0 + 1, 0).getDate();
          return new Date(ano, mes0, Math.min(diaEmissao, ultimoDia), 0, 0, 0, 0);
        })();

  const janelaHoras: 24 | 48 = base.getDate() <= 10 ? 48 : 24;
  const limite = new Date(base.getTime() + janelaHoras * 60 * 60 * 1000);
  const atrasado = hoje.getTime() > limite.getTime();
  const diasAtraso = atrasado
    ? Math.floor((hoje.getTime() - limite.getTime()) / (24 * 60 * 60 * 1000))
    : 0;

  return { atrasado, limite, diasAtraso, janelaHoras };
}

/** Competências consideradas por padrão: mês vigente + mês anterior. */
export function competenciasJanelaPadrao(hoje: Date = new Date()): string[] {
  const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  return [fmt(hoje), fmt(new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1))];
}

