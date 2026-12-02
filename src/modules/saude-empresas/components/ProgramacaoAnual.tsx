import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import {
  AlertCircle, CalendarPlus, Check, Clock3, Download, History, Loader2, Pencil, RotateCcw, Save, X,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ExportarProgramacaoDialog } from "./ExportarProgramacaoDialog";
import {
  useAnosProgramacaoAnual, useCriarProgramacaoAnual, useHistoricoProgramacaoAnual, useProgramacaoAnual, useSalvarProgramacaoAnual,
} from "../hooks/useProgramacaoAnual";
import { MESES_PT } from "../lib/palestras-calendario";
import {
  AVISO_SAIDA_PROGRAMACAO, clonarProgramacao, diferencasHistoricoProgramacao,
  itensProgramacaoAlterados, mensagemErroProgramacao, validarItensProgramacao,
  type ProgramacaoAnualItem, type SecaoProgramacaoAnual,
} from "../lib/programacao-anual";

interface Props {
  ano: number;
  podeEditar: boolean;
  onDirtyChange?: (dirty: boolean) => void;
}

const rotuloSecao = (secao: SecaoProgramacaoAnual) =>
  secao === "gestantes" ? "Palestras para Gestantes" : "Campanhas Mensais";

export function ProgramacaoAnual({ ano: anoInicial, podeEditar, onDirtyChange }: Props) {
  const [ano, setAno] = useState(anoInicial);
  const { data: anosExistentes = [] } = useAnosProgramacaoAnual();
  const criar = useCriarProgramacaoAnual();
  const [novoAberto, setNovoAberto] = useState(false);
  const [novoAno, setNovoAno] = useState("");
  const [aproveitar, setAproveitar] = useState(true);
  const [exportando, setExportando] = useState<SecaoProgramacaoAnual | null>(null);
  const anosOpcoes = useMemo(() => Array.from(new Set([...anosExistentes, ano])).sort((a, b) => a - b), [anosExistentes, ano]);
  const abrirNovo = () => {
    const maior = anosOpcoes.length ? Math.max(...anosOpcoes) : new Date().getFullYear();
    setNovoAno(String(maior + 1)); setAproveitar(true); setNovoAberto(true);
  };
  const criarNovo = async () => {
    const n = Number(novoAno);
    if (!Number.isInteger(n) || n < 2000 || n > 2200) { toast.error("Informe um ano válido."); return; }
    if (anosExistentes.includes(n)) { toast.error(`Já existe uma programação para ${n}. Selecione o ano na lista para editá-lo.`); return; }
    try {
      await criar.mutateAsync({ ano: n, copiarDe: aproveitar ? ano : null });
      toast.success(`Programação de ${n} criada. Os anos anteriores foram preservados.`);
      setNovoAberto(false); setAno(n);
    } catch (e) { toast.error(mensagemErroProgramacao(e)); }
  };
  const { data: dados = [], isLoading, isError, error, refetch, isFetching } = useProgramacaoAnual(ano);
  const salvar = useSalvarProgramacaoAnual(ano);
  const [editando, setEditando] = useState(false);
  const [base, setBase] = useState<ProgramacaoAnualItem[]>([]);
  const [rascunho, setRascunho] = useState<ProgramacaoAnualItem[]>([]);
  const [historicoAberto, setHistoricoAberto] = useState(false);
  const [confirmarCancelamento, setConfirmarCancelamento] = useState(false);
  const { data: historico = [], isLoading: carregandoHistorico } =
    useHistoricoProgramacaoAnual(ano, historicoAberto);

  const alteracoes = useMemo(() => itensProgramacaoAlterados(base, rascunho), [base, rascunho]);
  const dirty = editando && alteracoes.length > 0;
  const dadosDesatualizados = editando && base.some((item) => {
    const atual = dados.find((candidato) => candidato.id === item.id);
    return atual && atual.versao !== item.versao;
  });

  const ultimaAtualizacao = useMemo(() => {
    return dados
      .filter((item) => item.atualizado_por_nome)
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0] ?? null;
  }, [dados]);

  useEffect(() => { onDirtyChange?.(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const protegerLinks = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const origem = event.target instanceof Element ? event.target : null;
      const link = origem?.closest("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.href === window.location.href) return;
      if (!window.confirm(AVISO_SAIDA_PROGRAMACAO)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", protegerLinks, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", protegerLinks, true);
    };
  }, [dirty]);

  const iniciarEdicao = () => {
    setBase(clonarProgramacao(dados));
    setRascunho(clonarProgramacao(dados));
    setEditando(true);
  };

  const descartar = () => {
    setEditando(false);
    setBase([]);
    setRascunho([]);
    setConfirmarCancelamento(false);
  };

  const solicitarCancelamento = () => {
    if (dirty) setConfirmarCancelamento(true);
    else descartar();
  };

  const carregarVersaoAtual = () => {
    if (dirty && !window.confirm("Carregar a versão atual descartará suas alterações não salvas. Deseja continuar?")) return;
    setBase(clonarProgramacao(dados));
    setRascunho(clonarProgramacao(dados));
  };

  const atualizarItem = (
    id: string,
    campo: "titulo" | "tema" | "descricao" | "cor_nome" | "cor_hex",
    valor: string,
  ) => {
    setRascunho((atual) => atual.map((item) => item.id === id ? { ...item, [campo]: valor } : item));
  };

  const salvarAlteracoes = async () => {
    const erroValidacao = validarItensProgramacao(alteracoes);
    if (erroValidacao) {
      toast.error(erroValidacao);
      return;
    }
    if (alteracoes.length === 0) return;
    try {
      await salvar.mutateAsync(alteracoes);
      toast.success("Programação Anual atualizada e compartilhada com todos os usuários autorizados.");
      descartar();
    } catch (erro) {
      toast.error(mensagemErroProgramacao(erro));
    }
  };

  const itensDaSecao = (secao: SecaoProgramacaoAnual) =>
    (editando ? rascunho : dados).filter((item) => item.secao === secao).sort((a, b) => a.mes - b.mes);

  if (isLoading) {
    return <div className="space-y-4"><Skeleton className="h-20 w-full" /><Skeleton className="h-72 w-full" /><Skeleton className="h-72 w-full" /></div>;
  }

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Não foi possível carregar a Programação Anual</AlertTitle>
        <AlertDescription className="space-y-3">
          <p>{mensagemErroProgramacao(error)}</p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>Tentar novamente</Button>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-5">
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold text-base">Programação Anual</h2>
              <Select value={String(ano)} onValueChange={(v) => setAno(Number(v))} disabled={editando}>
                <SelectTrigger className="h-8 w-[100px]" aria-label="Ano da programação"><SelectValue /></SelectTrigger>
                <SelectContent>{anosOpcoes.map((a) => <SelectItem key={a} value={String(a)}>{a}</SelectItem>)}</SelectContent>
              </Select>
              {!podeEditar && <Badge variant="outline">Somente visualização</Badge>}
              {editando && <Badge variant="secondary">Modo de edição</Badge>}
            </div>
            <p className="text-xs text-muted-foreground">
              {podeEditar
                ? "Como Enfermeira, você pode atualizar os meses e compartilhar as alterações com todos os perfis autorizados."
                : "Consulte os temas, campanhas, descrições e cores definidos pela enfermagem."}
            </p>
            {ultimaAtualizacao && ultimaAtualizacao.ano === ano && (
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Clock3 className="h-3.5 w-3.5" />
                Última atualização: {format(new Date(ultimaAtualizacao.updated_at), "dd/MM/yyyy 'às' HH:mm")}
                {" "}— Alterado por: {ultimaAtualizacao.atualizado_por_nome}.
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setHistoricoAberto(true)}>
              <History className="mr-2 h-4 w-4" /> Histórico
            </Button>
            {!editando && dados.length > 0 && (
              <>
                <Button variant="outline" onClick={() => setExportando("gestantes")}>
                  <Download className="mr-2 h-4 w-4" /> Exportar Palestras para Gestantes
                </Button>
                <Button variant="outline" onClick={() => setExportando("campanhas")}>
                  <Download className="mr-2 h-4 w-4" /> Exportar Campanhas Mensais
                </Button>
              </>
            )}
            {podeEditar && !editando && (
              <Button variant="outline" onClick={abrirNovo}>
                <CalendarPlus className="mr-2 h-4 w-4" /> Nova programação anual
              </Button>
            )}
            {podeEditar && !editando && (
              <Button onClick={iniciarEdicao} disabled={dados.length === 0}>
                <Pencil className="mr-2 h-4 w-4" /> Editar programação
              </Button>
            )}
            {editando && (
              <>
                <Button variant="outline" onClick={solicitarCancelamento} disabled={salvar.isPending}>
                  <X className="mr-2 h-4 w-4" /> Cancelar
                </Button>
                <Button onClick={() => void salvarAlteracoes()} disabled={!dirty || salvar.isPending || dadosDesatualizados}>
                  {salvar.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  Salvar alterações{dirty ? ` (${alteracoes.length})` : ""}
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>

      {dadosDesatualizados && (
        <Alert className="border-warning/50 bg-warning/10">
          <AlertCircle className="h-4 w-4 text-warning" />
          <AlertTitle>Há uma versão mais recente</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>Outra pessoa atualizou esta programação. Para evitar sobrescrita, carregue a versão atual antes de salvar.</span>
            <Button variant="outline" size="sm" onClick={carregarVersaoAtual}>
              <RotateCcw className="mr-2 h-4 w-4" /> Carregar versão atual
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {dados.length === 0 ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">Nenhuma programação cadastrada para {ano}.</Card>
      ) : (
        <>
          <Card className="p-4">
            <h2 className="font-semibold text-base mb-3">Palestras para Gestantes — {ano}</h2>
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
              {itensDaSecao("gestantes").map((item) => (
                <div key={item.id} className="border rounded-lg p-3 space-y-3">
                  <div className="text-xs font-medium text-muted-foreground">{MESES_PT[item.mes - 1]}</div>
                  {editando ? (
                    <>
                      <div className="space-y-1.5">
                        <Label htmlFor={`${item.id}-titulo`}>Título da palestra</Label>
                        <Input id={`${item.id}-titulo`} value={item.titulo} maxLength={180}
                          placeholder="Título opcional" onChange={(e) => atualizarItem(item.id, "titulo", e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor={`${item.id}-tema`}>Tema do mês</Label>
                        <Input id={`${item.id}-tema`} value={item.tema} maxLength={300}
                          onChange={(e) => atualizarItem(item.id, "tema", e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor={`${item.id}-descricao`}>Conteúdo ou descrição</Label>
                        <Textarea id={`${item.id}-descricao`} value={item.descricao} maxLength={5000} rows={2}
                          placeholder="Descrição opcional" onChange={(e) => atualizarItem(item.id, "descricao", e.target.value)} />
                      </div>
                    </>
                  ) : (
                    <div className="space-y-1.5">
                      {item.titulo && <div className="text-sm font-semibold">{item.titulo}</div>}
                      <div className="text-sm font-medium">{item.tema || "Tema não informado"}</div>
                      {item.descricao && <p className="text-xs text-muted-foreground whitespace-pre-wrap">{item.descricao}</p>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <h2 className="font-semibold text-base mb-3">Campanhas Mensais — Calendário Colorido</h2>
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
              {itensDaSecao("campanhas").map((item) => (
                <div key={item.id} className="border rounded-lg p-3 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-3 min-h-[36px] self-stretch rounded-sm shrink-0 border border-border/40" style={{ backgroundColor: item.cor_hex }} />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-muted-foreground">
                        {MESES_PT[item.mes - 1]}{item.cor_nome ? ` · ${item.cor_nome}` : ""}
                      </div>
                      {!editando && (
                        <div className="space-y-1.5 mt-1">
                          {item.titulo && <div className="text-sm font-semibold">{item.titulo}</div>}
                          <div className="text-sm font-medium">{item.tema || "Tema não informado"}</div>
                          {item.descricao && <p className="text-xs text-muted-foreground whitespace-pre-wrap">{item.descricao}</p>}
                        </div>
                      )}
                    </div>
                  </div>
                  {editando && (
                    <>
                      <div className="space-y-1.5">
                        <Label htmlFor={`${item.id}-titulo`}>Nome da campanha</Label>
                        <Input id={`${item.id}-titulo`} value={item.titulo} maxLength={180}
                          placeholder="Nome opcional" onChange={(e) => atualizarItem(item.id, "titulo", e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor={`${item.id}-tema`}>Tema da campanha</Label>
                        <Input id={`${item.id}-tema`} value={item.tema} maxLength={300}
                          onChange={(e) => atualizarItem(item.id, "tema", e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor={`${item.id}-descricao`}>Descrição</Label>
                        <Textarea id={`${item.id}-descricao`} value={item.descricao} maxLength={5000} rows={2}
                          placeholder="Descrição opcional" onChange={(e) => atualizarItem(item.id, "descricao", e.target.value)} />
                      </div>
                      <div className="grid grid-cols-[1fr_auto] gap-2 items-end">
                        <div className="space-y-1.5">
                          <Label htmlFor={`${item.id}-cor-nome`}>Nome da cor</Label>
                          <Input id={`${item.id}-cor-nome`} value={item.cor_nome} maxLength={80}
                            onChange={(e) => atualizarItem(item.id, "cor_nome", e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor={`${item.id}-cor`}>Cor do mês</Label>
                          <Input id={`${item.id}-cor`} aria-label={`Cor de ${MESES_PT[item.mes - 1]}`} type="color"
                            className="h-11 w-16 cursor-pointer p-1" value={item.cor_hex}
                            onChange={(e) => atualizarItem(item.id, "cor_hex", e.target.value)} />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor={`${item.id}-cor-hex`}>Código da cor</Label>
                        <Input id={`${item.id}-cor-hex`} value={item.cor_hex} maxLength={7} spellCheck={false}
                          onChange={(e) => atualizarItem(item.id, "cor_hex", e.target.value)} />
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </>
      )}

      {isFetching && !isLoading && (
        <p className="text-xs text-muted-foreground flex items-center gap-1.5"><Loader2 className="h-3 w-3 animate-spin" /> Verificando atualizações…</p>
      )}

      <ExportarProgramacaoDialog secao={exportando} ano={ano} dados={dados} onClose={() => setExportando(null)} />

      <Dialog open={novoAberto} onOpenChange={(o) => !criar.isPending && setNovoAberto(o)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Nova programação anual</DialogTitle>
            <DialogDescription>Cria Palestras para Gestantes e Campanhas Mensais do novo ano. Os anos já cadastrados não são alterados.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="novo-ano">Ano</Label>
              <Input id="novo-ano" type="number" min={2000} max={2200} value={novoAno} onChange={(e) => setNovoAno(e.target.value)} />
            </div>
            {dados.length > 0 && (
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={aproveitar} onCheckedChange={(v) => setAproveitar(v === true)} />
                Aproveitar temas, descrições e cores de {ano} como ponto de partida
              </label>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setNovoAberto(false)} disabled={criar.isPending}>Cancelar</Button>
            <Button onClick={() => void criarNovo()} disabled={criar.isPending}>
              {criar.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Criar programação
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmarCancelamento} onOpenChange={setConfirmarCancelamento}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Descartar alterações não salvas?</AlertDialogTitle>
            <AlertDialogDescription>As mudanças feitas nesta edição serão perdidas e a versão anterior será mantida.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Continuar editando</AlertDialogCancel>
            <AlertDialogAction onClick={descartar}>Descartar alterações</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={historicoAberto} onOpenChange={setHistoricoAberto}>
        <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Histórico da Programação Anual</DialogTitle>
            <DialogDescription>Registros automáticos e somente de consulta. As 200 alterações mais recentes de {ano}.</DialogDescription>
          </DialogHeader>
          {carregandoHistorico ? (
            <div className="space-y-3"><Skeleton className="h-24 w-full" /><Skeleton className="h-24 w-full" /></div>
          ) : historico.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma alteração registrada neste ano.</p>
          ) : (
            <div className="space-y-3">
              {historico.map((registro) => {
                const diferencas = diferencasHistoricoProgramacao(registro.antes, registro.depois);
                return (
                  <div key={registro.id} className="rounded-lg border p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold">{rotuloSecao(registro.secao)} · {MESES_PT[registro.mes - 1]}</p>
                        <p className="text-xs text-muted-foreground">{registro.usuario_nome} · Perfil: {registro.usuario_perfil}</p>
                      </div>
                      <p className="text-xs text-muted-foreground">{format(new Date(registro.created_at), "dd/MM/yyyy 'às' HH:mm:ss")}</p>
                    </div>
                    <div className="space-y-2">
                      {diferencas.map((diferenca) => (
                        <div key={diferenca.campo} className="grid gap-2 rounded-md bg-muted/30 p-3 md:grid-cols-2">
                          <div>
                            <p className="text-xs font-medium text-muted-foreground">{diferenca.rotulo} — anterior</p>
                            <p className="mt-1 text-sm whitespace-pre-wrap">{diferenca.antes || "Não informado"}</p>
                          </div>
                          <div>
                            <p className="text-xs font-medium text-muted-foreground flex items-center gap-1"><Check className="h-3 w-3 text-success" /> {diferenca.rotulo} — atualizado</p>
                            <p className="mt-1 text-sm whitespace-pre-wrap">{diferenca.depois || "Não informado"}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
