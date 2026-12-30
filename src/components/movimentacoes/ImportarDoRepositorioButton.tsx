import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Archive, Check, CloudDownload, Loader2 } from "lucide-react";
import { avisoGeracaoArquivos, contarVidasExcel, formatarGeracao } from "@/lib/repositorio-vidas";
import { importarArquivosMovimentacao } from "@/services/importarArquivosMovimentacao";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { buscarArquivosRepositorio, carregarArquivoRepositorio, conferirContextoRepositorio, localizarContratosRepositorio, type ContratoRepositorio } from "@/services/importarDoRepositorio";
import type { ArquivoEnvio } from "@/lib/repositorio-envios";
import type { ContextoImportacao } from "@/services/importarArquivosMovimentacao";
import { validarContratoPortal, type ArquivoPortal } from "@/services/portalEmpresaRelatorios";

export type DestinoImportacao = { movimentacaoId: string; empresaId: string };

interface Props {
  movimentacaoId: string | null; empresaId: string | null; mes?: string; periodo?: string | null;
  disabled: boolean; onBusy: (busy: boolean) => void;
  onImportar: (arquivo: ArquivoPortal, signal: AbortSignal, destino: DestinoImportacao) => Promise<"ignorado" | void>;
}
type ItemContrato = ContratoRepositorio & { arquivos: ArquivoEnvio[]; vidas: number | null };
type Resumo = { contexto: ContextoImportacao; nome: string; nomeGrupo: string | null; itens: ItemContrato[] };
const destinoDe = (c: ContextoImportacao): DestinoImportacao => ({ movimentacaoId: c.movimentacaoId, empresaId: c.empresaId });

export function ImportarDoRepositorioButton({ movimentacaoId, empresaId, mes, periodo, disabled, onBusy, onImportar }: Props) {
  const [resumo, setResumo] = useState<Resumo | null>(null);
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [importando, setImportando] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const controller = useRef<AbortController | null>(null);
  useEffect(() => {
    setResumo(null); setMensagem(""); setBusy(false); setImportando(false); onBusy(false);
    return () => controller.current?.abort();
  }, [movimentacaoId, empresaId, mes, periodo]);
  const finalizar = () => { setBusy(false); onBusy(false); };
  const cancelar = () => { controller.current?.abort(); setResumo(null); finalizar(); };
  const buscar = async () => {
    if (!movimentacaoId || !empresaId || busy) return;
    const abort = new AbortController(); controller.current = abort;
    setBusy(true); onBusy(true); setMensagem("");
    try {
      const { data: emp, error } = await supabase.from("empresas").select("codigo_contrato").eq("id", empresaId).abortSignal(abort.signal).single();
      if (error) throw error;
      // Telas que não informam mês/período (Administradoras) usam os da própria movimentação.
      let mesMov = mes; let periodoMov = periodo;
      if (mesMov === undefined || periodoMov === undefined) {
        const { data: mov, error: movError } = await supabase.from("movimentacoes").select("mes_referencia, periodo").eq("id", movimentacaoId).abortSignal(abort.signal).single();
        if (movError) throw movError;
        mesMov ??= mov.mes_referencia;
        if (periodoMov === undefined) periodoMov = mov.periodo;
      }
      const contexto = { movimentacaoId, empresaId, contrato: String(validarContratoPortal(emp.codigo_contrato)), mes: mesMov, periodo: periodoMov ?? null };
      const nome = await conferirContextoRepositorio(contexto, abort.signal);
      const { nomeGrupo, contratos } = await localizarContratosRepositorio(contexto, nome, abort.signal);
      const itens = await Promise.all(contratos.map(async (c): Promise<ItemContrato> => {
        const ctx = c.contexto;
        if (!ctx) return { ...c, arquivos: [], vidas: null };
        const arquivos = await buscarArquivosRepositorio(ctx, abort.signal);
        const excel = arquivos.find(a => /\.xlsx?$/i.test(a.nome_arquivo));
        // Somente leitura: baixa a planilha para mostrar as vidas antes da confirmação.
        const vidas = excel ? await carregarArquivoRepositorio(excel, ctx, abort.signal).then(f => contarVidasExcel(f.blob)).catch(() => null) : null;
        return { ...c, arquivos, vidas };
      }));
      abort.signal.throwIfAborted();
      setResumo({ contexto, nome, nomeGrupo, itens });
    } catch (erro) {
      if (!abort.signal.aborted) { setMensagem(erro instanceof Error ? erro.message : "Não foi possível consultar o Repositório de Envios."); finalizar(); }
    }
  };
  const confirmar = async () => {
    const abort = controller.current;
    if (!resumo || !abort || importando) return;
    setImportando(true); setMensagem("");
    try {
      const atuais = await Promise.all(resumo.itens.map(async item => {
        if (!item.contexto) return item;
        await conferirContextoRepositorio(item.contexto, abort.signal);
        return { ...item, arquivos: await buscarArquivosRepositorio(item.contexto, abort.signal) };
      }));
      if (resumo.itens.some((item, i) => item.arquivos.some(a => !atuais[i].arquivos.some(atual => atual.id === a.id)))) {
        setResumo({ ...resumo, itens: atuais.map(item => ({ ...item, vidas: null })) });
        throw new Error("Os arquivos atuais mudaram. Confira a lista e confirme novamente.");
      }
      // Carregar todos antes de anexar: cancelar a consulta nunca cria anexos.
      const arquivos = await Promise.all(resumo.itens.flatMap(item => item.arquivos.map(async a => ({
        arquivo: await carregarArquivoRepositorio(a, item.contexto!, abort.signal), destino: destinoDe(item.contexto!),
      }))));
      let anexados = 0; let ignorados = 0; let falhas = 0;
      for (const { arquivo, destino } of arquivos) {
        abort.signal.throwIfAborted();
        try { if (await onImportar(arquivo, abort.signal, destino) === "ignorado") ignorados++; else anexados++; }
        catch (erro) { if (abort.signal.aborted) throw erro; falhas++; }
      }
      abort.signal.throwIfAborted();
      const semArquivos = resumo.nomeGrupo ? resumo.itens.filter(item => !item.arquivos.length).map(item => item.contrato) : [];
      setMensagem(`${anexados} arquivo(s) anexado(s)${resumo.nomeGrupo ? ", cada um no seu contrato" : ""}.${ignorados ? ` ${ignorados} já estavam anexados e foram ignorados.` : ""}${falhas ? ` ${falhas} não puderam ser anexados. Tente novamente.` : ""}${semArquivos.length ? ` Sem arquivos: contrato(s) ${semArquivos.join(", ")}.` : ""}`);
      setResumo(null); finalizar();
    } catch (erro) { if (!abort.signal.aborted) setMensagem(erro instanceof Error ? erro.message : "Não foi possível importar os arquivos."); }
    finally { if (!abort.signal.aborted) setImportando(false); }
  };
  const buscarPortal = async () => {
    const abort = controller.current;
    if (!resumo || !abort || importando) return;
    setImportando(true); setMensagem("Gerando relatórios novos no Portal...");
    try {
      const contextos = resumo.itens.flatMap(item => item.contexto ? [item.contexto] : []);
      let anexados = 0; let falhas = 0; let vidas: number | null = null; const comFalha: string[] = [];
      for (const [indice, contexto] of contextos.entries()) {
        if (contextos.length > 1) setMensagem(`Gerando relatórios novos no Portal... contrato ${contexto.contrato} (${indice + 1} de ${contextos.length})`);
        try {
          const r = await importarArquivosMovimentacao(contexto, abort.signal, arquivo => onImportar(arquivo, abort.signal, destinoDe(contexto)), () => {}, false, true);
          anexados += r.anexados; falhas += r.falhas; vidas = r.vidas;
          if (r.falhas) comFalha.push(contexto.contrato);
        } catch (erro) {
          // Fora de grupo, o erro aparece como antes; no grupo, um contrato não interrompe os demais.
          if (abort.signal.aborted || contextos.length === 1) throw erro;
          falhas++; comFalha.push(contexto.contrato);
        }
        abort.signal.throwIfAborted();
      }
      await queryClient.invalidateQueries({ queryKey: ["envios-empresa-arquivos"] });
      const detalhe = contextos.length > 1 ? `, cada um no seu contrato` : vidas != null ? ` — ${vidas} vidas` : "";
      setMensagem(`${anexados} arquivo(s) novo(s) do Portal anexado(s) e atualizado(s) no Repositório de Envios${detalhe}. Remova os anexos antigos, se houver.${falhas ? (contextos.length > 1 ? ` Alguns arquivos não puderam ser obtidos: contrato(s) ${comFalha.join(", ")}.` : " Alguns arquivos não puderam ser obtidos.") : ""}`);
      setResumo(null); finalizar();
    } catch (erro) { if (!abort.signal.aborted) setMensagem(erro instanceof Error ? erro.message : "Não foi possível buscar no Portal."); }
    finally { if (!abort.signal.aborted) setImportando(false); }
  };
  const total = resumo?.itens.reduce((n, item) => n + item.arquivos.length, 0) ?? 0;
  return <div className="min-w-0 space-y-1">
    <Button type="button" size="sm" disabled={disabled || busy || !movimentacaoId || !empresaId} onClick={buscar}>
      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Archive className="h-3.5 w-3.5" />}Importar do Repositório
    </Button>
    {!resumo && mensagem && <p role="status" className="text-xs text-muted-foreground break-words">{mensagem}</p>}
    <Dialog open={!!resumo} onOpenChange={open => { if (!open && !importando) cancelar(); }}>
      <DialogContent className="max-w-lg max-h-[85dvh] overflow-y-auto" onEscapeKeyDown={e => { if (importando) e.preventDefault(); }} onInteractOutside={e => { if (importando) e.preventDefault(); }}>
        <DialogHeader><DialogTitle>Arquivos encontrados no Repositório</DialogTitle><DialogDescription>{resumo?.nomeGrupo ? `Grupo: ${resumo.nomeGrupo} · cada arquivo será anexado no seu contrato` : resumo?.nome}</DialogDescription></DialogHeader>
        {resumo && <>
          <dl className="grid grid-cols-2 gap-3 text-sm"><div><dt className="text-muted-foreground">{resumo.nomeGrupo ? "Contratos do grupo" : "Contrato"}</dt><dd>{resumo.nomeGrupo ? resumo.itens.length : resumo.contexto.contrato}</dd></div><div><dt className="text-muted-foreground">Competência</dt><dd>{resumo.contexto.mes.split("-").reverse().join("/")}</dd></div><div><dt className="text-muted-foreground">Período</dt><dd>{resumo.contexto.periodo || "—"}</dd></div></dl>
          {resumo.itens.map(item => {
            const aviso = item.arquivos.length ? avisoGeracaoArquivos(item.arquivos.map(a => a.nome_arquivo), resumo.contexto.periodo, resumo.contexto.mes) : null;
            return <section key={item.empresaId} aria-label={`Contrato ${item.contrato}`} className={resumo.nomeGrupo ? "space-y-3 rounded-lg border border-border p-3" : "space-y-3"}>
              {resumo.nomeGrupo && <h3 className="break-words text-sm font-semibold">{item.contrato} · {item.nome}</h3>}
              {item.arquivos.length ? <ul className="space-y-3">{item.arquivos.map(a => <li key={a.id} className="flex min-w-0 gap-2 text-sm"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /><div className="min-w-0"><p className="font-medium">{a.tipo_relatorio} - {a.nome_arquivo.split(".").pop()?.toUpperCase()} <span className="font-normal text-muted-foreground">· v{a.versao}</span></p><p className="break-words text-xs text-muted-foreground">{a.nome_arquivo}</p>{formatarGeracao(a.nome_arquivo) && <p className="text-xs text-muted-foreground">Gerado em {formatarGeracao(a.nome_arquivo)}</p>}</div></li>)}</ul>
                : <p className="text-sm text-muted-foreground">{item.contexto ? "Nenhum arquivo atual encontrado no Repositório para esta movimentação." : "Sem movimentação neste mês e período."}</p>}
              {item.vidas != null && <p className="text-sm">Vidas no relatório: <span className="font-semibold tabular-nums">{item.vidas}</span></p>}
              {aviso && <div role="alert" className="space-y-2 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm">
                <p className="flex gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />{aviso}</p>
              </div>}
            </section>;
          })}
          <Button type="button" size="sm" variant="outline" disabled={importando} onClick={buscarPortal}><CloudDownload className="h-3.5 w-3.5" />{resumo.nomeGrupo ? "Buscar versão nova no Portal (todo o grupo)" : "Buscar versão nova no Portal"}</Button>
          {mensagem && <p role="alert" className="text-sm text-destructive">{mensagem}</p>}
          <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" disabled={importando} onClick={cancelar}>Cancelar</Button><Button type="button" disabled={importando || !total} onClick={confirmar}>{importando && <Loader2 className="h-4 w-4 animate-spin" />}{importando ? "Importando..." : "Importar arquivos"}</Button></div>
        </>}
      </DialogContent>
    </Dialog>
  </div>;
}
