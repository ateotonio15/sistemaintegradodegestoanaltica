import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  ChevronRight,
  Circle,
  Clock,
  Headphones,
  History,
  ImagePlus,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { Ticks, statusFromMsg } from "@/components/atendimentos/Ticks";
import { setorFilaAtendimento } from "@/lib/atendimento-setor";
import { agruparRespostasNaoLidas } from "@/lib/atendimento-notificacoes";

type ChatMsg =
  | { key: string; role: "user"; text: string; at?: string; lida_em?: string | null }
  | { key: string; role: "assistant"; text: string; setor?: string; at?: string }
  | { key: string; role: "staff"; text: string; at?: string; lida_em?: string | null };

const setorLabel: Record<string, string> = {
  cadastro: "Cadastro",
};

const setorClasses: Record<string, string> = {
  cadastro: "bg-primary/10 text-primary border-primary/20",
};

const statusMeta: Record<string, { label: string; className: string }> = {
  aberto: {
    label: "Aberto",
    className:
      "bg-[hsl(var(--warning)/0.14)] text-[hsl(var(--warning))] border-[hsl(var(--warning)/0.3)]",
  },
  em_andamento: {
    label: "Em andamento",
    className:
      "bg-[hsl(var(--info)/0.12)] text-[hsl(var(--info))] border-[hsl(var(--info)/0.25)]",
  },
  resolvido: {
    label: "Resolvido",
    className:
      "bg-[hsl(var(--success)/0.12)] text-[hsl(var(--success))] border-[hsl(var(--success)/0.25)]",
  },
};

interface AtendimentoHist {
  id: string;
  mensagem_original: string;
  resumo: string | null;
  setor_destino: string;
  status: string;
  criado_em: string;
}

interface RespostaNaoLida {
  id: string;
  atendimento_id: string;
  autor_tipo: "staff" | "empresa";
  lida_em: string | null;
}

function fmtDataHora(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

type DialogMode = { kind: "new" } | { kind: "existing"; atendimentoId: string } | null;

export function ChatAtendimento() {
  const { user, empresaVinculadaId, activeEmpresaId } = useAuth();
  const empresaId = activeEmpresaId ?? empresaVinculadaId;
  const qc = useQueryClient();
  const [mode, setMode] = useState<DialogMode>(null);

  const { data: historico } = useQuery({
    queryKey: ["portal-atendimentos-hist", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("atendimentos")
        .select("id, mensagem_original, resumo, setor_destino, status, criado_em")
        .eq("empresa_id", empresaId!)
        .order("criado_em", { ascending: false })
        .limit(30);
      if (error) throw error;
      return (data ?? []) as AtendimentoHist[];
    },
  });

  const { data: respostasNaoLidas = [] } = useQuery({
    queryKey: ["portal-respostas-nao-lidas", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("atendimentos_mensagens")
        .select("id, atendimento_id, autor_tipo, lida_em, atendimentos!inner(empresa_id)")
        .eq("autor_tipo", "staff")
        .is("lida_em", null)
        .eq("atendimentos.empresa_id", empresaId!);
      if (error) throw error;
      return (data ?? []) as RespostaNaoLida[];
    },
  });

  const respostasPorConversa = useMemo(
    () => agruparRespostasNaoLidas(respostasNaoLidas),
    [respostasNaoLidas],
  );
  const totalRespostasNaoLidas = Object.values(respostasPorConversa)
    .reduce((total, quantidade) => total + quantidade, 0);
  const historicoIdsRef = useRef<Set<string>>(new Set());
  const modoRef = useRef<DialogMode>(null);

  useEffect(() => {
    historicoIdsRef.current = new Set((historico ?? []).map((a) => a.id));
    modoRef.current = mode;
  }, [historico, mode]);

  // Avisa assim que o Cadastro responder, mesmo com a conversa fechada.
  useEffect(() => {
    if (!empresaId || !user?.id) return;
    const channel = supabase
      .channel(`portal-respostas-${empresaId}-${user.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "atendimentos_mensagens", filter: "autor_tipo=eq.staff" },
        (payload) => {
          const row = payload.new as { atendimento_id: string };
          if (!historicoIdsRef.current.has(row.atendimento_id)) return;
          qc.invalidateQueries({ queryKey: ["portal-respostas-nao-lidas", empresaId] });
          const aberta = modoRef.current?.kind === "existing"
            && modoRef.current.atendimentoId === row.atendimento_id;
          if (!aberta) {
            toast.info("Nova resposta do Cadastro", {
              description: "Sua conversa no Atendimento foi respondida.",
              action: {
                label: "Ver resposta",
                onClick: () => setMode({ kind: "existing", atendimentoId: row.atendimento_id }),
              },
            });
          }
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "atendimentos_mensagens", filter: "autor_tipo=eq.staff" },
        (payload) => {
          const row = payload.new as { atendimento_id: string };
          if (historicoIdsRef.current.has(row.atendimento_id)) {
            qc.invalidateQueries({ queryKey: ["portal-respostas-nao-lidas", empresaId] });
          }
        },
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [empresaId, user?.id, qc]);

  const abertos = (historico ?? []).filter((a) => a.status !== "resolvido").length;

  return (
    <Card className="overflow-hidden rounded-xl border-border bg-card shadow-none">
      <CardHeader className="flex flex-row items-center gap-2 space-y-0 border-b border-border px-4 py-3 md:px-6 md:py-4">
        <Headphones className="h-4 w-4 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground md:text-sm">
            Atendimento
            {totalRespostasNaoLidas > 0 && (
              <Badge variant="destructive" className="text-[10px]">
                {totalRespostasNaoLidas}
              </Badge>
            )}
          </CardTitle>
          <p className="mt-1 text-[11px] font-normal normal-case tracking-normal text-muted-foreground md:text-xs">
            {totalRespostasNaoLidas > 0
              ? `${totalRespostasNaoLidas} resposta${totalRespostasNaoLidas > 1 ? "s" : ""} nova${totalRespostasNaoLidas > 1 ? "s" : ""}`
              : abertos > 0
                ? `${abertos} conversa${abertos > 1 ? "s" : ""} em aberto`
                : "Fale com nossa equipe"}
          </p>
        </div>
        <Button size="sm" onClick={() => setMode({ kind: "new" })} className="h-8 shrink-0 gap-1.5 px-3 text-xs">
          <Plus className="h-3.5 w-3.5" />
          Nova conversa
        </Button>
      </CardHeader>

      <CardContent className="p-0">
        <div className="max-h-[420px] space-y-3 overflow-y-auto px-4 py-4 md:px-6">
          <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            <History className="h-3.5 w-3.5 text-primary" />
            Conversas anteriores
          </div>

          {(historico?.length ?? 0) === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border/70 bg-muted/20 px-6 py-10 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                <MessageSquare className="h-5 w-5" />
              </div>
              <p className="text-sm font-medium text-foreground">
                Nenhuma conversa por aqui ainda
              </p>
              <p className="text-xs text-muted-foreground max-w-xs">
                Inicie uma nova conversa e sua solicitação será encaminhada ao Cadastro.
              </p>
              <Button size="sm" className="mt-2 gap-1.5" onClick={() => setMode({ kind: "new" })}>
                <Plus className="h-4 w-4" />
                Iniciar conversa
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/60 bg-card">
              {historico!.map((a) => {
                const st = statusMeta[a.status] ?? {
                  label: a.status,
                  className: "bg-muted text-foreground border-border",
                };
                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => setMode({ kind: "existing", atendimentoId: a.id })}
                      className="group flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-muted/50"
                    >
                      <div
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
                          setorClasses[a.setor_destino] ?? "bg-muted",
                        )}
                      >
                        <MessageSquare className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="mb-0.5 flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium capitalize text-foreground">
                            {setorLabel[a.setor_destino] ?? a.setor_destino}
                          </span>
                          <Badge
                            variant="outline"
                            className={cn("gap-1 text-[10px] font-medium", st.className)}
                          >
                            <Circle className="h-1.5 w-1.5 fill-current" />
                            {st.label}
                          </Badge>
                          {(respostasPorConversa[a.id] ?? 0) > 0 && (
                            <Badge variant="destructive" className="text-[10px] font-medium">
                              {respostasPorConversa[a.id] > 1
                                ? `${respostasPorConversa[a.id]} novas respostas`
                                : "Nova resposta"}
                            </Badge>
                          )}
                        </div>
                        <p className="line-clamp-1 text-xs text-muted-foreground">
                          {a.resumo || a.mensagem_original}
                        </p>
                        <div className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground/80">
                          <Clock className="h-3 w-3" />
                          {fmtDataHora(a.criado_em)}
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </CardContent>

      <ConversaDialog
        mode={mode}
        onClose={() => {
          setMode(null);
          qc.invalidateQueries({ queryKey: ["portal-atendimentos-hist", empresaId] });
        }}
        historico={historico ?? []}
        userId={user?.id ?? null}
        empresaId={empresaId}
        onRespostasLidas={() => qc.invalidateQueries({ queryKey: ["portal-respostas-nao-lidas", empresaId] })}
      />
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* Dialog unificado: nova conversa OU conversa existente                       */
/* -------------------------------------------------------------------------- */

function ConversaDialog({
  mode,
  onClose,
  historico,
  userId,
  empresaId,
  onRespostasLidas,
}: {
  mode: DialogMode;
  onClose: () => void;
  historico: AtendimentoHist[];
  userId: string | null;
  empresaId: string | null;
  onRespostasLidas: () => void;
}) {
  const open = !!mode;
  const isNew = mode?.kind === "new";
  const atendimentoId =
    mode?.kind === "existing" ? mode.atendimentoId : null;
  const atendimento = atendimentoId
    ? historico.find((h) => h.id === atendimentoId) ?? null
    : null;

  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentAtdId, setCurrentAtdId] = useState<string | null>(null);
  const [currentSetor, setCurrentSetor] = useState<string | null>(null);
  const [pendingImages, setPendingImages] = useState<{ url: string; name: string }[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const subRef = useRef<string | null>(null);

  // Carrega mensagens ao abrir (existente) ou reseta (nova)
  useEffect(() => {
    if (!open) return;
    setInput("");
    setPendingImages([]);
    if (isNew) {
      setMessages([
        {
          key: "greet",
          role: "assistant",
          text:
            "Olá! Descreva sua solicitação e ela será encaminhada ao Cadastro.",
        },
      ]);
      setCurrentAtdId(null);
      setCurrentSetor(null);
    } else if (atendimento) {
      setCurrentAtdId(atendimento.id);
      setCurrentSetor(atendimento.setor_destino);
      (async () => {
        const { data } = await (supabase as any)
          .from("atendimentos_mensagens")
          .select("id, autor_tipo, mensagem, criado_em, lida_em")
          .eq("atendimento_id", atendimento.id)
          .order("criado_em", { ascending: true });
        const initial: ChatMsg[] = [
          {
            key: `orig-${atendimento.id}`,
            role: "user",
            text: atendimento.mensagem_original,
            at: atendimento.criado_em,
          },
        ];
        (data ?? []).forEach((m: any) => {
          initial.push({
            key: m.id,
            role: m.autor_tipo === "empresa" ? "user" : "staff",
            text: m.mensagem,
            at: m.criado_em,
            lida_em: m.lida_em,
          });
        });
        setMessages(initial);
      })();
    }
    setTimeout(() => inputRef.current?.focus(), 60);
  }, [open, isNew, atendimento?.id]);

  // Realtime: escuta novas mensagens (staff) + updates de leitura nas mensagens da empresa
  useEffect(() => {
    if (!currentAtdId) return;
    if (subRef.current === currentAtdId) return;
    subRef.current = currentAtdId;
    const channel = supabase
      .channel(`portal-conv-${currentAtdId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "atendimentos_mensagens",
          filter: `atendimento_id=eq.${currentAtdId}`,
        },
        (payload) => {
          const row = payload.new as any;
          if (row.autor_tipo !== "staff") return;
          setMessages((m) => [
            ...m,
            { key: row.id, role: "staff", text: row.mensagem, at: row.criado_em, lida_em: row.lida_em },
          ]);
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "atendimentos_mensagens",
          filter: `atendimento_id=eq.${currentAtdId}`,
        },
        (payload) => {
          const row = payload.new as any;
          setMessages((prev) =>
            prev.map((m) => (m.key === row.id ? ({ ...m, lida_em: row.lida_em } as ChatMsg) : m)),
          );
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
      subRef.current = null;
    };
  }, [currentAtdId]);

  // Marca mensagens do staff como lidas quando a conversa está aberta
  useEffect(() => {
    if (!open || !currentAtdId) return;
    const unread = messages
      .filter((m) => m.role === "staff" && !(m as any).lida_em && !m.key.startsWith("orig-"))
      .map((m) => m.key);
    if (unread.length === 0) return;
    (async () => {
      const nowIso = new Date().toISOString();
      await (supabase as any)
        .from("atendimentos_mensagens")
        .update({ lida_em: nowIso })
        .in("id", unread);
      setMessages((prev) =>
        prev.map((m) =>
          unread.includes(m.key) ? ({ ...m, lida_em: nowIso } as ChatMsg) : m,
        ),
      );
      onRespostasLidas();
    })();
  }, [open, currentAtdId, messages, onRespostasLidas]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);



  async function uploadImage(file: File) {
    if (!userId) {
      toast.error("Sessão expirada");
      return;
    }
    if (!file.type.startsWith("image/")) {
      toast.error("Selecione uma imagem");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Imagem acima de 8MB");
      return;
    }
    setUploading(true);
    try {
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("atendimentos-anexos")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (upErr) throw upErr;
      // Signed URL válida por 1 ano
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

  function composeBody(texto: string, imgs: { url: string; name: string }[]) {
    const parts: string[] = [];
    if (texto) parts.push(texto);
    imgs.forEach((i) => parts.push(`![${i.name}](${i.url})`));
    return parts.join("\n\n");
  }

  async function enviar() {
    if (status === "resolvido") {
      toast.error("Esta conversa já foi resolvida.");
      return;
    }
    const texto = input.trim();
    const imgs = pendingImages;
    if ((!texto && imgs.length === 0) || loading) return;
    const body = composeBody(texto, imgs);
    setInput("");
    setPendingImages([]);
    const tempKey = `u-${Date.now()}`;
    setMessages((m) => [...m, { key: tempKey, role: "user", text: body }]);
    setLoading(true);
    try {
      if (!currentAtdId) {
        // Nova conversa → classificar via edge function
        const mensagemClass = texto || (imgs.length > 0 ? "[Imagem enviada]" : "");
        const { data, error } = await supabase.functions.invoke("classificar-atendimento", {
          body: {
            mensagem: mensagemClass,
            empresa_id: empresaId,
            mensagem_completa: body,
          },
        });
        if (error) throw error;
        if ((data as any)?.error) throw new Error((data as any).error);
        const atdId = (data as any).atendimento_id as string | undefined;
        const setor = setorFilaAtendimento((data as any)?.setor_destino);
        setMessages((m) => [
          ...m,
          {
            key: `a-${Date.now()}`,
            role: "assistant",
            text: (data as any).resposta as string,
            setor,
          },
        ]);
        if (atdId) {
          setCurrentAtdId(atdId);
          setCurrentSetor(setor ?? null);
          // Se houver imagens, adiciona como mensagem da empresa para ficar visível ao staff
          if (imgs.length > 0 && userId) {
            await (supabase as any).from("atendimentos_mensagens").insert({
              atendimento_id: atdId,
              autor_tipo: "empresa",
              autor_id: userId,
              mensagem: body,
            });
          }
        }
      } else {
        // Conversa existente → insere mensagem da empresa
        if (!userId) throw new Error("Sessão expirada");
        const { data: inserted, error } = await (supabase as any)
          .from("atendimentos_mensagens")
          .insert({
            atendimento_id: currentAtdId,
            autor_tipo: "empresa",
            autor_id: userId,
            mensagem: body,
          })
          .select("id, criado_em")
          .single();
        if (error) throw error;
        if (inserted) {
          setMessages((prev) =>
            prev.map((m) =>
              m.key === tempKey
                ? ({ ...m, key: inserted.id, at: inserted.criado_em } as ChatMsg)
                : m,
            ),
          );
        }
      }
    } catch (err: any) {
      toast.error(err?.message ?? "Erro ao enviar mensagem");
      setMessages((m) => m.filter((x) => x.key !== tempKey));
      setInput(texto);
      setPendingImages(imgs);
    } finally {
      setLoading(false);
    }
  }

  function onKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      enviar();
    }
  }

  const setor = currentSetor ?? atendimento?.setor_destino;
  const status = atendimento?.status ?? (isNew ? "aberto" : null);
  const st = status
    ? statusMeta[status] ?? { label: status, className: "bg-muted border-border" }
    : null;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex max-h-[85vh] max-w-2xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b bg-gradient-to-r from-primary/5 via-transparent to-transparent px-5 py-3">
          <DialogTitle className="flex items-center gap-2 text-base">
            <div
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-lg border",
                setor ? setorClasses[setor] : "bg-primary/10 text-primary border-primary/20",
              )}
            >
              <MessageSquare className="h-4 w-4" />
            </div>
            {isNew && !currentAtdId
              ? "Nova conversa"
              : `Conversa · ${setor ? setorLabel[setor] ?? setor : ""}`}
          </DialogTitle>
          <DialogDescription className="flex items-center gap-2 pt-1 text-xs">
            {st && (
              <Badge variant="outline" className={cn("gap-1 text-[10px]", st.className)}>
                <Circle className="h-1.5 w-1.5 fill-current" />
                {st.label}
              </Badge>
            )}
            {atendimento && (
              <span className="text-muted-foreground">{fmtDataHora(atendimento.criado_em)}</span>
            )}
          </DialogDescription>
        </DialogHeader>

        <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-muted/20 px-5 py-4">
          {messages.map((m) => (
            <div
              key={m.key}
              className={m.role === "user" ? "flex justify-end" : "flex justify-start"}
            >
              {m.role !== "user" && (
                <div className="mr-2 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  {m.role === "staff" ? (
                    <Headphones className="h-3.5 w-3.5" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                </div>
              )}
              <div
                className={cn(
                  "max-w-[82%] rounded-2xl px-4 py-2.5 text-sm shadow-sm",
                  m.role === "user"
                    ? "rounded-br-sm bg-primary text-primary-foreground"
                    : m.role === "staff"
                    ? "rounded-bl-sm border border-border/60 bg-card text-foreground"
                    : "rounded-bl-sm bg-card border border-border/60 text-foreground",
                )}
              >
                {m.role === "assistant" && (m as any).setor && (
                  <div className="mb-1.5">
                    <Badge
                      variant="outline"
                      className={cn("text-[10px] font-medium", setorClasses[(m as any).setor])}
                    >
                      Encaminhado · {setorLabel[(m as any).setor] ?? (m as any).setor}
                    </Badge>
                  </div>
                )}
                {m.role === "staff" && (
                  <div className="mb-1.5">
                    <Badge className="text-[10px] font-medium">Resposta da equipe</Badge>
                  </div>
                )}
                <div className="prose prose-sm max-w-none dark:prose-invert prose-p:my-1 prose-img:my-1 prose-img:rounded-lg prose-img:max-h-72">
                  <ReactMarkdown
                    components={{
                      img: ({ node, ...props }) => (
                        <a href={props.src as string} target="_blank" rel="noreferrer">
                          <img {...props} className="rounded-lg max-h-72 border border-border/40" />
                        </a>
                      ),
                    }}
                  >
                    {m.text}
                  </ReactMarkdown>
                </div>
                {m.at && (
                  <div
                    className={cn(
                      "mt-1 flex items-center gap-1 text-[10px]",
                      m.role === "user" ? "justify-end opacity-80" : "text-muted-foreground",
                    )}
                  >
                    <span>{fmtDataHora(m.at)}</span>
                    {m.role === "user" && !m.key.startsWith("orig-") && (
                      <Ticks status={statusFromMsg(m as any)} />
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="mr-2 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Sparkles className="h-3.5 w-3.5" />
              </div>
              <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm bg-card border border-border/60 px-4 py-2 text-sm text-muted-foreground shadow-sm">
                <Loader2 className="h-4 w-4 animate-spin" />
                {currentAtdId ? "Enviando..." : "Registrando sua solicitação..."}
              </div>
            </div>
          )}
        </div>

        <Separator />
        {status === "resolvido" ? (
          <div className="bg-muted/40 p-4 text-center text-sm text-muted-foreground">
            Esta conversa foi marcada como <strong>Resolvida</strong> e está encerrada.
            Para uma nova solicitação, inicie uma nova conversa.
          </div>
        ) : (
        <div className="bg-background p-3">
          {pendingImages.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-2">
              {pendingImages.map((img, i) => (
                <div
                  key={img.url}
                  className="group relative h-16 w-16 overflow-hidden rounded-lg border border-border/60 bg-muted"
                >
                  <img src={img.url} alt={img.name} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() =>
                      setPendingImages((p) => p.filter((_, idx) => idx !== i))
                    }
                    className="absolute inset-0 flex items-center justify-center bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100"
                    aria-label="Remover imagem"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="flex items-end gap-2 rounded-xl border border-border/70 bg-card p-2 shadow-sm focus-within:ring-2 focus-within:ring-primary/30">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadImage(f);
              }}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9 shrink-0 text-muted-foreground hover:text-foreground"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading || loading}
              title="Anexar imagem"
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImagePlus className="h-4 w-4" />
              )}
            </Button>
            <Textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKey}
              placeholder={
                currentAtdId ? "Escreva uma resposta..." : "Descreva sua solicitação..."
              }
              rows={2}
              disabled={loading}
              className="min-h-[44px] flex-1 resize-none border-0 bg-transparent p-1.5 text-sm shadow-none focus-visible:ring-0"
            />
            <Button
              onClick={enviar}
              disabled={loading || (!input.trim() && pendingImages.length === 0)}
              size="icon"
              className="h-9 w-9 shrink-0"
              aria-label="Enviar mensagem"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
          <p className="mt-1.5 px-1 text-[11px] text-muted-foreground">
            <kbd className="rounded border border-border bg-background px-1 py-px text-[10px]">
              Enter
            </kbd>{" "}
            enviar ·{" "}
            <kbd className="rounded border border-border bg-background px-1 py-px text-[10px]">
              Shift+Enter
            </kbd>{" "}
            nova linha · anexe imagens com o ícone 📎
          </p>
        </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
