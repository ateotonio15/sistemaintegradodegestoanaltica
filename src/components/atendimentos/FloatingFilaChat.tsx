import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  MessageSquare,
  ArrowLeft,
  Send,
  Loader2,
  CheckCircle2,
  Paperclip,
  X as XIcon,
  Search,
  Inbox,
  Clock,
  CheckCheck,
  Building2,
  Download,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { MensagemBody } from "@/components/atendimentos/MensagemBody";
import { Ticks, statusFromMsg } from "@/components/atendimentos/Ticks";
import { contarConversasComNovidade } from "@/lib/atendimento-notificacoes";
import { formatChatDayLabel, formatChatTime, toISODate } from "@/lib/date-utils";

function timeAgo(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "agora";
  if (diff < 3600) return `${Math.floor(diff / 60)}min`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d`;
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

function initials(name?: string | null) {
  if (!name) return "?";
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
}

function avatarColor(seed: string) {
  const palette = [
    "from-emerald-500/80 to-teal-600/80",
    "from-sky-500/80 to-blue-600/80",
    "from-violet-500/80 to-fuchsia-600/80",
    "from-amber-500/80 to-orange-600/80",
    "from-rose-500/80 to-pink-600/80",
    "from-cyan-500/80 to-emerald-600/80",
  ];
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return palette[h % palette.length];
}

type Setor = "cadastro" | "relacionamento" | "financeiro";
type Status = "aberto" | "em_andamento" | "resolvido";

const statusConversa: Record<Status, { label: string; className: string }> = {
  aberto: {
    label: "Aberto",
    className: "border-[hsl(var(--warning)/0.3)] bg-[hsl(var(--warning)/0.12)] text-[hsl(var(--warning))]",
  },
  em_andamento: {
    label: "Em andamento",
    className: "border-[hsl(var(--info)/0.25)] bg-[hsl(var(--info)/0.12)] text-[hsl(var(--info))]",
  },
  resolvido: {
    label: "Resolvido",
    className: "border-[hsl(var(--success)/0.25)] bg-[hsl(var(--success)/0.12)] text-[hsl(var(--success))]",
  },
};

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

async function entregarImagem(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: blob.type });
  const touch = window.matchMedia("(pointer: coarse)").matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return;
    } catch (error) {
      if ((error as DOMException).name === "AbortError") return;
    }
  }
  downloadBlob(blob, filename);
}

interface Atendimento {
  id: string;
  empresa_id: string;
  mensagem_original: string;
  resumo: string | null;
  setor_destino: Setor;
  setor_original: Setor;
  status: Status;
  criado_em: string;
  atualizado_em: string;
  empresas?: { nome: string | null } | null;
}

interface Mensagem {
  id: string;
  autor_id: string;
  autor_tipo: "staff" | "empresa";
  autor_nome?: string | null;
  original?: boolean;
  mensagem: string;
  criado_em: string;
  lida_em: string | null;
}

export function FloatingFilaChat() {
  const { user, role, isAdmin } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [pendingImages, setPendingImages] = useState<Array<{ url: string; name: string }>>([]);
  const [uploading, setUploading] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"todos" | Status>("todos");
  const [confirmarResolucao, setConfirmarResolucao] = useState(false);
  const [resolvendo, setResolvendo] = useState(false);
  const [imagemAmpliada, setImagemAmpliada] = useState<{ url: string; nome: string } | null>(null);
  const [imagemBlob, setImagemBlob] = useState<Blob | null>(null);
  const [carregandoImagem, setCarregandoImagem] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const replyRef = useRef<HTMLTextAreaElement>(null);

  async function anexarImagem(file: File) {
    if (!user) return;
    if (!file.type.startsWith("image/")) { toast.error("Selecione uma imagem"); return; }
    if (file.size > 8 * 1024 * 1024) { toast.error("Imagem acima de 8MB"); return; }
    setUploading(true);
    try {
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("atendimentos-anexos")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (upErr) throw upErr;
      const { data: signed, error: sErr } = await supabase.storage
        .from("atendimentos-anexos")
        .createSignedUrl(path, 60 * 60 * 24 * 365);
      if (sErr || !signed?.signedUrl) throw sErr ?? new Error("Erro ao gerar URL");
      setPendingImages((p) => [...p, { url: signed.signedUrl, name: file.name }]);
    } catch (err: any) {
      toast.error(err?.message ?? "Erro ao enviar imagem");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  const canShow = !!user && role !== "financeiro";

  const { data: atendimentos = [] } = useQuery({
    queryKey: ["floating-fila", "cadastro"],
    enabled: canShow && !!user,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("atendimentos")
        .select("*, empresas:empresa_id (nome)")
        .eq("setor_destino", "cadastro")
        .order("status", { ascending: true })
        .order("criado_em", { ascending: false })
        .limit(80);
      if (error) throw error;
      return (data ?? []) as unknown as Atendimento[];
    },
  });

  // Realtime: refresh on any change
  useEffect(() => {
    if (!canShow || !user) return;
    const ch = supabase
      .channel("floating-fila-rt-" + user.id)
      .on("postgres_changes", { event: "*", schema: "public", table: "atendimentos" }, () => {
        qc.invalidateQueries({ queryKey: ["floating-fila"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "atendimentos_mensagens" }, () => {
        qc.invalidateQueries({ queryKey: ["floating-mensagens"] });
        qc.invalidateQueries({ queryKey: ["floating-nao-lidas"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [canShow, user, qc]);

  const { data: mensagens = [] } = useQuery({
    queryKey: ["floating-mensagens", selectedId],
    enabled: !!selectedId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("atendimentos_mensagens")
        .select("id, autor_id, autor_tipo, mensagem, criado_em, lida_em")
        .eq("atendimento_id", selectedId!)
        .order("criado_em", { ascending: true });
      if (error) throw error;

      const rows = (data ?? []) as Mensagem[];
      const autores = [...new Set(rows.filter((m) => m.autor_tipo === "staff").map((m) => m.autor_id))];
      if (autores.length === 0) return rows;

      // O nome é apenas apresentação: se não puder ser lido, a conversa continua disponível.
      const { data: perfis, error: erroPerfis } = await supabase
        .from("profiles")
        .select("user_id, display_name")
        .in("user_id", autores);
      if (erroPerfis) return rows;

      const nomes = new Map((perfis ?? []).map((p) => [p.user_id, p.display_name]));
      return rows.map((m) => ({ ...m, autor_nome: nomes.get(m.autor_id) ?? null }));
    },
  });

  const { data: mensagensNaoLidas = [] } = useQuery({
    queryKey: ["floating-nao-lidas", "cadastro"],
    enabled: canShow && !!user,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("atendimentos_mensagens")
        .select("atendimento_id, autor_tipo, lida_em, atendimentos!inner(setor_destino)")
        .eq("autor_tipo", "empresa")
        .is("lida_em", null)
        .eq("atendimentos.setor_destino", "cadastro");
      if (error) throw error;
      return (data ?? []) as Array<{
        atendimento_id: string;
        autor_tipo: "staff" | "empresa";
        lida_em: string | null;
      }>;
    },
  });

  const novidades = contarConversasComNovidade(atendimentos, mensagensNaoLidas);
  const contagens = {
    todos: atendimentos.length,
    aberto: atendimentos.filter((a) => a.status === "aberto").length,
    em_andamento: atendimentos.filter((a) => a.status === "em_andamento").length,
    resolvido: atendimentos.filter((a) => a.status === "resolvido").length,
  };
  const q = query.trim().toLowerCase();
  const listaFiltrada = atendimentos.filter((a) => {
    if (filter !== "todos" && a.status !== filter) return false;
    if (!q) return true;
    return (
      (a.empresas?.nome ?? "").toLowerCase().includes(q) ||
      (a.resumo ?? "").toLowerCase().includes(q) ||
      a.mensagem_original.toLowerCase().includes(q)
    );
  });
  const selected = atendimentos.find((a) => a.id === selectedId) ?? null;

  // Ao abrir uma conversa nova, ela deixa de ser uma novidade pendente.
  useEffect(() => {
    if (!open || !selected || selected.status !== "aberto") return;
    (async () => {
      const { error } = await supabase
        .from("atendimentos")
        .update({ status: "em_andamento" })
        .eq("id", selected.id);
      if (!error) qc.invalidateQueries({ queryKey: ["floating-fila"] });
    })();
  }, [open, selected?.id, selected?.status, qc]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [mensagens, selectedId]);

  useEffect(() => {
    const campo = replyRef.current;
    if (!campo) return;
    campo.style.height = "auto";
    campo.style.height = `${Math.min(campo.scrollHeight, 128)}px`;
  }, [reply, selectedId, selected?.status]);

  // Prepara a imagem ao ampliar para que o download não perca o clique no celular.
  useEffect(() => {
    if (!imagemAmpliada) {
      setImagemBlob(null);
      setCarregandoImagem(false);
      return;
    }

    let ativo = true;
    setImagemBlob(null);
    setCarregandoImagem(true);
    fetch(imagemAmpliada.url)
      .then((response) => {
        if (!response.ok) throw new Error("Não foi possível carregar a imagem");
        return response.blob();
      })
      .then((blob) => {
        if (ativo) setImagemBlob(blob);
      })
      .catch(() => {
        if (ativo) toast.error("Não foi possível preparar o download da imagem");
      })
      .finally(() => {
        if (ativo) setCarregandoImagem(false);
      });

    return () => { ativo = false; };
  }, [imagemAmpliada]);

  // Marca mensagens da empresa como lidas ao abrir a conversa flutuante
  useEffect(() => {
    if (!selectedId || !open || mensagens.length === 0) return;
    const unread = mensagens.filter((m) => m.autor_tipo === "empresa" && !m.lida_em).map((m) => m.id);
    if (unread.length === 0) return;
    (async () => {
      await (supabase as any)
        .from("atendimentos_mensagens")
        .update({ lida_em: new Date().toISOString() })
        .in("id", unread);
      qc.invalidateQueries({ queryKey: ["floating-mensagens", selectedId] });
    })();
  }, [selectedId, open, mensagens, qc]);

  async function enviar() {
    if (!selected || !user) return;
    const text = reply.trim();
    if (!text && pendingImages.length === 0) return;
    const parts: string[] = [];
    if (text) parts.push(text);
    pendingImages.forEach((i) => parts.push(`![${i.name}](${i.url})`));
    const mensagem = parts.join("\n\n");
    setSending(true);
    const { error } = await (supabase as any).from("atendimentos_mensagens").insert({
      atendimento_id: selected.id,
      autor_tipo: "staff",
      autor_id: user.id,
      mensagem,
    });
    setSending(false);
    if (error) return toast.error(error.message);
    setReply("");
    setPendingImages([]);
    qc.invalidateQueries({ queryKey: ["floating-mensagens", selected.id] });
    if (selected.status === "aberto") {
      await supabase.from("atendimentos").update({ status: "em_andamento" }).eq("id", selected.id);
      qc.invalidateQueries({ queryKey: ["floating-fila"] });
    }
  }

  async function marcarResolvido() {
    if (!selected) return;
    setResolvendo(true);
    const { error } = await supabase.from("atendimentos").update({ status: "resolvido" }).eq("id", selected.id);
    setResolvendo(false);
    if (error) return toast.error(error.message);
    toast.success("Atendimento resolvido");
    qc.invalidateQueries({ queryKey: ["floating-fila"] });
  }

  async function reabrirAtendimento() {
    if (!selected) return;
    setResolvendo(true);
    const { error } = await supabase.from("atendimentos").update({ status: "em_andamento" }).eq("id", selected.id);
    setResolvendo(false);
    if (error) return toast.error(error.message);
    toast.success("Atendimento reaberto");
    qc.invalidateQueries({ queryKey: ["floating-fila"] });
  }

  function baixarImagemAmpliada() {
    if (!imagemAmpliada || !imagemBlob) return;
    void entregarImagem(imagemBlob, imagemAmpliada.nome || "imagem-atendimento");
  }

  const itensConversa: Mensagem[] = selected ? [
    {
      id: `original-${selected.id}`,
      autor_id: "",
      autor_tipo: "empresa",
      mensagem: selected.mensagem_original,
      criado_em: selected.criado_em,
      lida_em: null,
      original: true,
    },
    ...mensagens,
  ] : [];

  if (!canShow) return null;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={cn(
          "fixed bottom-4 right-3 z-40 group flex items-center justify-center rounded-2xl h-11 w-11 shadow-xl transition-all duration-300 opacity-60 hover:opacity-100 focus-visible:opacity-100",
          "bg-gradient-to-br from-primary via-primary to-primary/80 text-primary-foreground",
          "hover:scale-105 hover:shadow-2xl active:scale-95",
          "ring-1 ring-primary/20",
          novidades > 0 && "animate-[pulse_2.4s_ease-in-out_infinite]"
        )}
        title="Central de atendimentos"
        aria-label="Central de atendimentos"
      >
        <MessageSquare className="h-6 w-6 drop-shadow-sm transition-transform group-hover:rotate-[-6deg]" />
        {novidades > 0 && (
          <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold px-1.5 ring-2 ring-background shadow-md">
            {novidades > 99 ? "99+" : novidades}
          </span>
        )}
        {novidades > 0 && (
          <span className="absolute inset-0 rounded-2xl ring-2 ring-primary/40 animate-ping opacity-40 pointer-events-none" />
        )}
      </button>


      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="flex h-[100dvh] w-full flex-col gap-0 p-0 sm:max-w-lg">
          {selected ? (
            <>
              <SheetHeader className="shrink-0 border-b bg-background px-3 py-3 pr-12">
                <div className="flex items-center gap-2">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-9 w-9 shrink-0"
                    onClick={() => setSelectedId(null)}
                    aria-label="Voltar para a lista de atendimentos"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <SheetTitle className="min-w-0 truncate text-sm">
                        {selected.empresas?.nome ?? "Empresa"}
                      </SheetTitle>
                      <Badge variant="outline" className={cn("shrink-0 text-[10px]", statusConversa[selected.status].className)}>
                        {statusConversa[selected.status].label}
                      </Badge>
                    </div>
                    <SheetDescription className="mt-0.5 text-xs">Atendimento ao Cadastro</SheetDescription>
                  </div>
                </div>
              </SheetHeader>

              <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-muted/20">
                <div className="mx-auto flex w-full max-w-2xl flex-col px-3 py-3 sm:px-5">
                  {itensConversa.map((m, index) => {
                    const equipe = m.autor_tipo === "staff";
                    const dia = toISODate(m.criado_em);
                    const diaAnterior = index > 0 ? toISODate(itensConversa[index - 1].criado_em) : null;
                    const autor = equipe
                      ? `Cadastro${m.autor_nome ? ` · ${m.autor_nome}` : ""}`
                      : "Empresa";

                    return (
                      <div key={m.id}>
                        {(index === 0 || dia !== diaAnterior) && (
                          <div className="flex justify-center py-3">
                            <span className="rounded-full border border-border/60 bg-background px-3 py-1 text-[11px] font-medium text-muted-foreground shadow-sm">
                              {formatChatDayLabel(m.criado_em)}
                            </span>
                          </div>
                        )}
                        <div className={cn("flex py-1", equipe ? "justify-end" : "justify-start")}>
                          <div
                            className={cn(
                              "max-w-[88%] rounded-2xl border px-3 py-2.5 text-sm shadow-sm sm:max-w-[82%]",
                              equipe
                                ? "rounded-br-md border-primary bg-primary text-primary-foreground"
                                : "rounded-bl-md border-border/70 bg-card text-card-foreground",
                            )}
                          >
                            <div className={cn(
                              "mb-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium",
                              equipe ? "text-primary-foreground/85" : "text-muted-foreground",
                            )}>
                              <span>{autor}</span>
                              {m.original && <span className="font-normal">· Início da conversa</span>}
                            </div>
                            <MensagemBody
                              text={m.mensagem}
                              onImageClick={setImagemAmpliada}
                              imageClassName="max-h-80 w-full min-w-44 rounded-xl"
                            />
                            <div
                              className={cn(
                                "mt-1.5 flex items-center gap-1 text-[11px]",
                                equipe ? "justify-end text-primary-foreground/80" : "text-muted-foreground",
                              )}
                              title={new Date(m.criado_em).toLocaleString("pt-BR")}
                            >
                              <span>{formatChatTime(m.criado_em)}</span>
                              {equipe && <Ticks status={statusFromMsg({ key: m.id, lida_em: m.lida_em })} />}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="shrink-0 border-t bg-background p-3">
                {selected.status === "resolvido" ? (
                  <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/30 px-4 py-3 text-center sm:flex-row sm:text-left">
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[hsl(var(--success))]" />
                      <div>
                        <p className="font-medium text-foreground">Atendimento resolvido</p>
                        <p className="text-xs text-muted-foreground">A conversa fica disponível para consulta.</p>
                      </div>
                    </div>
                    <Button size="sm" variant="outline" onClick={reabrirAtendimento} disabled={resolvendo}>
                      {resolvendo ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <RotateCcw className="mr-1.5 h-4 w-4" />}
                      Reabrir conversa
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {pendingImages.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {pendingImages.map((img, i) => (
                          <div key={`${img.url}-${i}`} className="relative">
                            <img src={img.url} alt={img.name} className="h-16 w-16 rounded-lg border border-border object-cover" />
                            <button
                              type="button"
                              onClick={() => setPendingImages((p) => p.filter((_, idx) => idx !== i))}
                              className="absolute -right-1.5 -top-1.5 rounded-full bg-destructive p-1 text-destructive-foreground"
                              aria-label={`Remover anexo ${img.name}`}
                            >
                              <XIcon className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => { const f = e.target.files?.[0]; if (f) anexarImagem(f); }}
                    />
                    <div className="rounded-xl border border-input bg-background p-1.5 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
                      <div className="flex items-end gap-1.5">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-9 w-9 shrink-0"
                          disabled={uploading}
                          onClick={() => fileInputRef.current?.click()}
                          title="Anexar imagem"
                          aria-label="Anexar imagem"
                        >
                          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4" />}
                        </Button>
                        <Textarea
                          ref={replyRef}
                          value={reply}
                          onChange={(e) => setReply(e.target.value)}
                          placeholder="Escreva uma resposta…"
                          rows={1}
                          className="max-h-32 min-h-9 min-w-0 flex-1 resize-none overflow-y-auto border-0 bg-transparent px-2 py-2 text-sm shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              void enviar();
                            }
                          }}
                        />
                        <Button
                          size="sm"
                          className="h-9 shrink-0 gap-1.5"
                          onClick={enviar}
                          disabled={sending || uploading || (!reply.trim() && pendingImages.length === 0)}
                        >
                          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                          Enviar
                        </Button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <Button size="sm" variant="outline" onClick={() => setConfirmarResolucao(true)} disabled={resolvendo}>
                        <CheckCircle2 className="mr-1.5 h-4 w-4" /> Resolver
                      </Button>
                      <p className="hidden text-[11px] text-muted-foreground sm:block">
                        Enter para enviar · Shift + Enter para nova linha
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <SheetHeader className="p-4 border-b bg-gradient-to-br from-primary/10 via-background to-background space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-md shrink-0">
                      <MessageSquare className="h-5 w-5 text-primary-foreground" />
                    </div>
                    <div className="min-w-0">
                      <SheetTitle className="text-base leading-tight">Central de atendimentos</SheetTitle>
                      <SheetDescription className="text-xs mt-0.5 truncate">
                        Setor: <span className="font-medium text-foreground/80">Cadastro</span>
                      </SheetDescription>
                    </div>
                  </div>
                </div>

                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Buscar empresa ou mensagem…"
                    className="pl-9 h-9 bg-background/70"
                  />
                </div>

                <div className="flex items-center gap-1 -mx-1 overflow-x-auto scrollbar-none">
                  {([
                    { key: "todos", label: "Todos", icon: Inbox, count: contagens.todos },
                    { key: "aberto", label: "Abertos", icon: MessageSquare, count: contagens.aberto },
                    { key: "em_andamento", label: "Andamento", icon: Clock, count: contagens.em_andamento },
                    { key: "resolvido", label: "Resolvidos", icon: CheckCheck, count: contagens.resolvido },
                  ] as const).map((t) => {
                    const active = filter === t.key;
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.key}
                        onClick={() => setFilter(t.key as any)}
                        className={cn(
                          "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all",
                          active
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {t.label}
                        <span className={cn(
                          "ml-0.5 px-1.5 rounded-full text-[10px] tabular-nums",
                          active ? "bg-primary-foreground/20" : "bg-muted",
                        )}>
                          {t.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </SheetHeader>

              <ScrollArea className="flex-1">
                <div className="p-2 space-y-1">
                  {listaFiltrada.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                      <div className="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center mb-3">
                        <Inbox className="h-6 w-6 text-muted-foreground" />
                      </div>
                      <p className="text-sm font-medium">
                        {query ? "Nenhum resultado" : "Caixa vazia"}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {query ? "Tente outra busca." : "Novos atendimentos aparecerão aqui."}
                      </p>
                    </div>
                  )}
                  {listaFiltrada.map((a) => {
                    const nome = a.empresas?.nome ?? "Empresa";
                    const isAberto = a.status === "aberto";
                    const isAndamento = a.status === "em_andamento";
                    const isResolvido = a.status === "resolvido";
                    return (
                      <button
                        key={a.id}
                        onClick={() => setSelectedId(a.id)}
                        className={cn(
                          "w-full text-left p-3 rounded-xl transition-all group relative",
                          "hover:bg-muted/70 hover:shadow-sm active:scale-[0.99]",
                          "border border-transparent hover:border-border/60",
                          isAberto && "bg-destructive/[0.04]",
                          isResolvido && "opacity-75",
                        )}
                      >
                        {isAberto && (
                          <span className="absolute left-0 top-3 bottom-3 w-1 rounded-r bg-destructive" />
                        )}
                        <div className="flex items-start gap-3">
                          <div
                            className={cn(
                              "h-10 w-10 shrink-0 rounded-xl bg-gradient-to-br flex items-center justify-center text-white text-xs font-semibold shadow-sm ring-1 ring-black/5",
                              avatarColor(nome),
                            )}
                          >
                            {initials(nome) || <Building2 className="h-4 w-4" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 mb-0.5">
                              <span className="font-semibold text-sm truncate flex-1">{nome}</span>
                              <span className="text-[10px] text-muted-foreground tabular-nums shrink-0">
                                {timeAgo(a.atualizado_em || a.criado_em)}
                              </span>
                            </div>
                            <p className={cn(
                              "text-xs line-clamp-2 leading-snug",
                              isAberto ? "text-foreground/90 font-medium" : "text-muted-foreground",
                            )}>
                              {a.resumo || a.mensagem_original}
                            </p>
                            <div className="flex items-center gap-1.5 mt-2">
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-muted text-[10px] font-medium capitalize text-muted-foreground">
                                {a.setor_destino}
                              </span>
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium",
                                  isAberto && "bg-destructive/15 text-destructive",
                                  isAndamento && "bg-amber-500/15 text-amber-700 dark:text-amber-400",
                                  isResolvido && "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
                                )}
                              >
                                <span className={cn(
                                  "h-1.5 w-1.5 rounded-full",
                                  isAberto && "bg-destructive animate-pulse",
                                  isAndamento && "bg-amber-500",
                                  isResolvido && "bg-emerald-500",
                                )} />
                                {isAberto ? "Aberto" : isAndamento ? "Em andamento" : "Resolvido"}
                              </span>
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </ScrollArea>
            </>

          )}
        </SheetContent>
      </Sheet>

      <Dialog open={!!imagemAmpliada} onOpenChange={(aberta) => { if (!aberta) setImagemAmpliada(null); }}>
        <DialogContent className="max-w-4xl gap-3 p-4 sm:p-5">
          {imagemAmpliada && (
            <>
              <DialogHeader className="pr-8">
                <DialogTitle className="truncate text-sm">{imagemAmpliada.nome}</DialogTitle>
                <DialogDescription className="text-xs">Imagem enviada na conversa</DialogDescription>
              </DialogHeader>
              <div className="flex max-h-[70vh] min-h-48 items-center justify-center overflow-hidden rounded-xl bg-muted/30 p-2">
                <img
                  src={imagemAmpliada.url}
                  alt={imagemAmpliada.nome}
                  className="max-h-[66vh] max-w-full object-contain"
                />
              </div>
              <div className="flex justify-end">
                <Button onClick={baixarImagemAmpliada} disabled={!imagemBlob || carregandoImagem}>
                  {carregandoImagem ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                  {carregandoImagem ? "Preparando imagem…" : "Baixar imagem"}
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmarResolucao} onOpenChange={setConfirmarResolucao}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Resolver atendimento?</AlertDialogTitle>
            <AlertDialogDescription>
              A conversa ficará disponível para consulta e poderá ser reaberta depois, se necessário.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={resolvendo}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => void marcarResolvido()} disabled={resolvendo}>
              {resolvendo ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Sim, resolver
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
