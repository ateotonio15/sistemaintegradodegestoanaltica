import { supabase } from "@/integrations/supabase/client";
import { todayLocalISO } from "@/lib/date-utils";
import { gerarRelatorioPortal } from "@/services/portalEmpresaRelatorios";
import { lerVidasRelatorio, compararVidas, baseComparacaoVidas, formatarMesVidas, type ComparacaoVidas, type VidaRelatorio } from "@/lib/vidas-contrato-comparacao";

export interface VidasDoMes { encontrados: number; vidas: VidaRelatorio[]; nomes: string[] }
export interface ContratoVidas { id: string; codigo_contrato: string | null }
export interface ResultadoVidasContrato { res: ComparacaoVidas; mesBase: string | null; arquivoPeriodo: string; arquivoAtual: string }

/** Falta de relatório do Cadastro (não é falha do sistema): o contrato fica sem recálculo e o histórico não é tocado. */
export class RelatorioVidasAusente extends Error {
  constructor(mensagem: string) { super(mensagem); this.name = "RelatorioVidasAusente"; }
}

/** Relatórios de vidas (Excel) do Cadastro de um mês: anexos manuais do fechamento e Repositório de Envios. */
export async function lerVidasCadastroDoMes(empresaId: string, mesAlvo: string): Promise<VidasDoMes> {
  // SOMENTE os anexos colocados manualmente no fechamento do mês
  // (não usa Faturamento, implantação nem arquivos importados por API)
  const { data: movs, error } = await supabase.from("movimentacoes").select("id")
    .eq("empresa_id", empresaId).eq("mes_referencia", mesAlvo);
  if (error) throw error;
  const movIds = (movs ?? []).map((m: any) => m.id);
  const { data: anexos, error: eAnx } = movIds.length
    ? await supabase.from("anexos_movimentacao").select("storage_path, nome_arquivo")
        .in("movimentacao_id", movIds).is("origem_importacao", null)
    : { data: [], error: null } as any;
  if (eAnx) throw eAnx;
  const fontes: any[] = (anexos ?? []).filter((a: any) => /\.xlsx?$/i.test(a.nome_arquivo))
    .map((a: any) => ({ ...a, bucket: "anexos-movimentacoes" }));
  // Repositório de Envios: somente arquivos enviados por usuários do Cadastro, versão original do período
  const { data: repo, error: eRepo } = await supabase.from("envios_empresa_arquivos")
    .select("bucket, storage_path, nome_arquivo, versao, enviado_por")
    .eq("empresa_id", empresaId).eq("competencia", mesAlvo).order("versao", { ascending: true });
  if (eRepo) throw eRepo;
  const repoExcel = (repo ?? []).filter((a: any) => /\.xlsx?$/i.test(a.nome_arquivo) && a.enviado_por);
  if (repoExcel.length) {
    const ids = [...new Set(repoExcel.map((a: any) => a.enviado_por))];
    const { data: papeis } = await supabase.from("user_roles").select("user_id").eq("role", "comum").in("user_id", ids);
    const cadastro = new Set((papeis ?? []).map((p: any) => p.user_id));
    const doCadastro = repoExcel.find((a: any) => cadastro.has(a.enviado_por));
    if (doCadastro) fontes.push(doCadastro);
  }
  const vidas = new Map<string, VidaRelatorio>();
  const nomes: string[] = [];
  for (const f of fontes) {
    const { data: blob } = await supabase.storage.from(f.bucket).download(f.storage_path);
    if (!blob) continue;
    const lidas = lerVidasRelatorio(await blob.arrayBuffer());
    if (!lidas.length) continue;
    lidas.forEach((v) => vidas.set(v.chave, v));
    nomes.push(f.nome_arquivo);
  }
  return { encontrados: fontes.length, vidas: [...vidas.values()], nomes };
}

async function lerVidasAtualizadas(contrato: ContratoVidas) {
  const atual = await gerarRelatorioPortal(contrato.codigo_contrato, "xlsx", new AbortController().signal);
  return { vidas: lerVidasRelatorio(await atual.blob.arrayBuffer()), nome: atual.nome_arquivo };
}

export interface OpcoesRecalculoVidas {
  mesAtual?: string;
  /** false: não gera o relatório de hoje; devolve null quando a comparação dependeria dele. */
  usarAtualizado?: boolean;
  lerMes?: (empresaId: string, mes: string) => Promise<VidasDoMes>;
  lerAtualizado?: (contrato: ContratoVidas) => Promise<{ vidas: VidaRelatorio[]; nome: string }>;
}

/**
 * Regra única do recálculo de vidas (individual e em lote): mês anterior compara com o fechamento
 * do mês seguinte; só o mês corrente (ou o seguinte ainda sem fechamento) usa o relatório de hoje.
 */
export async function calcularVidasContrato(contrato: ContratoVidas, mesRef: string, opcoes: OpcoesRecalculoVidas = {}): Promise<ResultadoVidasContrato | null> {
  const lerMes = opcoes.lerMes ?? lerVidasCadastroDoMes;
  const lerAtualizado = opcoes.lerAtualizado ?? lerVidasAtualizadas;
  const periodo = await lerMes(contrato.id, mesRef);
  if (!periodo.encontrados) throw new RelatorioVidasAusente(`Não há relatório de vidas (Excel) do Cadastro deste contrato em ${formatarMesVidas(mesRef)} — nem anexado no fechamento, nem no Repositório de Envios.`);
  if (!periodo.nomes.length) throw new RelatorioVidasAusente(`Os arquivos anexados em ${formatarMesVidas(mesRef)} não puderam ser lidos como relatório de vidas.`);
  const base = baseComparacaoVidas(mesRef, opcoes.mesAtual ?? todayLocalISO().slice(0, 7));
  const arquivoPeriodo = `${formatarMesVidas(mesRef)}: ${periodo.nomes.join(", ")}`;
  if (base.tipo === "mes_seguinte") {
    const seguinte = await lerMes(contrato.id, base.mes);
    if (seguinte.nomes.length) {
      return { res: compararVidas(periodo.vidas, seguinte.vidas, base.mes), mesBase: base.mes, arquivoPeriodo, arquivoAtual: `${formatarMesVidas(base.mes)}: ${seguinte.nomes.join(", ")}` };
    }
    if (!base.permiteAtualizado) throw new RelatorioVidasAusente(`Para conferir ${formatarMesVidas(mesRef)} é preciso o relatório de vidas (Excel) do Cadastro de ${formatarMesVidas(base.mes)}, e ele não foi encontrado — nem anexado no fechamento, nem no Repositório de Envios.`);
  }
  if (opcoes.usarAtualizado === false) return null;
  const atual = await lerAtualizado(contrato);
  return { res: compararVidas(periodo.vidas, atual.vidas, mesRef), mesBase: null, arquivoPeriodo, arquivoAtual: `Relatório atualizado: ${atual.nome}` };
}

/** Grava entradas, saídas e reativações do mês. Não altera as vidas ativas do contrato. */
export async function salvarHistoricoVidas(empresaId: string, mesRef: string, res: ComparacaoVidas) {
  const { error } = await supabase.from("vidas_historico_administradoras").upsert({
    empresa_id: empresaId, mes_referencia: mesRef,
    entradas: res.entradas.length, saidas: res.saidas.length, reativacoes: res.reativacoes.length,
    total_anterior: res.periodo, total_atual: res.atualizado, calculado_em: new Date().toISOString(),
  }, { onConflict: "empresa_id,mes_referencia" });
  if (error) throw error;
}
