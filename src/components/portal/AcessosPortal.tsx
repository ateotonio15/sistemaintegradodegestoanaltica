import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, KeyRound, Pencil, Send, Trash2 } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { CENARIO_PORTAL, MODELO_ACESSO_PORTAL } from "@/lib/email-modelos";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { descreverLeituraEmail, avisoLeituraEmail, type LeituraEmail } from "@/lib/email-leitura";
import { formatarEnvioRelatorio } from "@/lib/relatorio-envio-historico";

type Acesso = { id: string; empresa_id: string; usuario: string; senha_inicial: string; email_destino: string | null; rastreamento_id: string | null; enviado_em: string | null };
type Empresa = { id: string; nome: string; codigo_contrato: string | null; email_empresa: string | null };
type Form = { id?: string; empresa_id: string; usuario: string; senha_inicial: string; email_destino: string };

export function AcessosPortal() {
  const qc = useQueryClient();
  const [busca, setBusca] = useState("");
  const [visiveis, setVisiveis] = useState<Set<string>>(new Set());
  const [form, setForm] = useState<Form | null>(null);
  const [texto, setTexto] = useState<{ assunto: string; corpo: string; fechamento: string; fonte: string } | null>(null);
  const [editando, setEditando] = useState(false);
  const [emailAberto, setEmailAberto] = useState(true);
  const [enviando, setEnviando] = useState<Set<string>>(new Set());
  const [progresso, setProgresso] = useState("");
  // Texto inicial: modelo do Portal salvo em "Modelos" (ativo primeiro); sem ele, o texto padrão.
  useQuery({ queryKey: ["portal-acessos-modelo"], queryFn: async () => {
    const { data } = await supabase.from("email_modelos").select("assunto, corpo, fechamento, fonte, status").eq("cenario", CENARIO_PORTAL).order("atualizado_em", { ascending: false });
    const m = (data ?? []).find(x => x.status === "ativo") ?? data?.[0];
    const base = m ?? MODELO_ACESSO_PORTAL;
    setTexto(t => t ?? { assunto: base.assunto, corpo: base.corpo, fechamento: base.fechamento ?? "", fonte: base.fonte ?? "Calibri" });
    return true;
  }});

  const empresas = useQuery({ queryKey: ["portal-acessos-empresas"], queryFn: async () => {
    const { data, error } = await supabase.from("empresas").select("id, nome, codigo_contrato, email_empresa").eq("status_empresa", "Ativa").order("nome");
    if (error) throw error; return (data ?? []) as Empresa[];
  }});
  const acessos = useQuery({ queryKey: ["portal-acessos"], queryFn: async () => {
    const { data, error } = await supabase.from("portal_acessos").select("id, empresa_id, usuario, senha_inicial, email_destino, rastreamento_id, enviado_em");
    if (error) throw error; return (data ?? []) as Acesso[];
  }});
  // Mesmos destinatários usados no último envio de Movimentações; sem envio, o e-mail da empresa.
  const destinos = useQuery({ queryKey: ["portal-acessos-destinos"], queryFn: async () => {
    const mapa = new Map<string, string>();
    for (let de = 0; ; de += 1000) {
      const { data, error } = await supabase.from("movimentacao_relatorios").select("destinatarios, atualizado_em, movimentacoes!inner(empresa_id)").neq("destinatarios", "").order("atualizado_em", { ascending: false }).range(de, de + 999);
      if (error) throw error;
      for (const l of (data ?? []) as unknown as { destinatarios: string; movimentacoes: { empresa_id: string } }[]) if (!mapa.has(l.movimentacoes.empresa_id)) mapa.set(l.movimentacoes.empresa_id, l.destinatarios);
      if (!data || data.length < 1000) break;
    }
    return mapa;
  }});
  const ids = (acessos.data ?? []).map(a => a.rastreamento_id).filter(Boolean) as string[];
  const leituras = useQuery({ queryKey: ["portal-acessos-leituras", ids], enabled: ids.length > 0, refetchInterval: 60_000, queryFn: async () => {
    const { data, error } = await supabase.from("email_rastreamentos").select("id, criado_em, aberto_em, aberto_vezes, cliques, ultimo_evento_em, suspeito, destinatarios").in("id", ids);
    if (error) throw error; return new Map((data ?? []).map(l => [l.id, l as LeituraEmail]));
  }});

  const nomes = useMemo(() => new Map((empresas.data ?? []).map(e => [e.id, e])), [empresas.data]);
  const linhas = useMemo(() => {
    const t = busca.trim().toLowerCase();
    const porEmpresa = new Map((acessos.data ?? []).map(a => [a.empresa_id, a]));
    return (empresas.data ?? []).map(e => ({ e, a: porEmpresa.get(e.id) ?? null, destino: destinos.data?.get(e.id) || e.email_empresa || "" }))
      .filter(({ a, e, destino }) => !t || [e.nome, e.codigo_contrato, a?.usuario, destino].some(v => v?.toLowerCase().includes(t)));
  }, [acessos.data, empresas.data, destinos.data, busca]);

  const salvar = useMutation({ mutationFn: async (f: Form) => {
    if (!f.usuario.trim() || !f.senha_inicial.trim()) throw new Error("Preencha usuário e senha.");
    const { data: u } = await supabase.auth.getUser();
    const dados = { empresa_id: f.empresa_id, usuario: f.usuario.trim(), senha_inicial: f.senha_inicial.trim(), email_destino: null, atualizado_em: new Date().toISOString(), atualizado_por: u.user?.id ?? null };
    const { error } = f.id ? await supabase.from("portal_acessos").update(dados).eq("id", f.id) : await supabase.from("portal_acessos").insert(dados);
    if (error) throw new Error(error.code === "23505" ? "Essa empresa já tem acesso cadastrado." : error.message);
  }, onSuccess: () => { toast.success("Acesso salvo"); setForm(null); qc.invalidateQueries({ queryKey: ["portal-acessos"] }); }, onError: (e: Error) => toast.error(e.message) });
  const excluir = useMutation({ mutationFn: async (id: string) => { const { error } = await supabase.from("portal_acessos").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["portal-acessos"] }), onError: (e: Error) => toast.error(e.message) });

  const enviarUma = async (empresaId: string) => {
    if (!texto) throw new Error("Texto do e-mail não carregado");
    const { data, error } = await supabase.functions.invoke("enviar-acesso-portal", { body: { empresa_id: empresaId, ...texto } });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
  };
  const enviar = async (alvos: { id: string; nome: string }[]) => {
    if (!alvos.length) { toast.error("Nenhuma empresa com usuário, senha e e-mail preenchidos."); return; }
    if (!window.confirm(alvos.length === 1 ? `Enviar o e-mail do Portal para ${alvos[0].nome}?` : `Enviar o e-mail do Portal para ${alvos.length} empresas?`)) return;
    setEnviando(new Set(alvos.map(a => a.id)));
    let ok = 0; const falhas: string[] = [];
    for (const [i, a] of alvos.entries()) {
      setProgresso(`Enviando ${i + 1} de ${alvos.length}...`);
      try { await enviarUma(a.id); ok++; } catch (e) { falhas.push(`${a.nome}: ${e instanceof Error ? e.message : e}`); }
      setEnviando(s => { const n = new Set(s); n.delete(a.id); return n; });
    }
    setProgresso("");
    qc.invalidateQueries({ queryKey: ["portal-acessos"] });
    if (ok) toast.success(`${ok} e-mail(s) enviado(s)`);
    if (falhas.length) toast.error(`${falhas.length} não enviado(s)`, { description: falhas.slice(0, 5).join("\n") });
  };
  const prontas = linhas.filter(l => l.a?.usuario && l.a?.senha_inicial && l.destino && !l.a?.enviado_em).map(l => ({ id: l.e.id, nome: l.e.nome }));
  const alternar = (id: string) => setVisiveis(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  return <Card>
    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
      <div><CardTitle className="flex items-center gap-2 text-base"><KeyRound className="h-4 w-4 text-primary" />Acessos do Portal</CardTitle>
        <CardDescription>Todas as empresas ativas. Preencha usuário e senha de cada contrato; o e-mail de destino é o mesmo do envio de Movimentações.</CardDescription></div>
      <div className="flex gap-2"><Input placeholder="Empresa, contrato ou usuário..." value={busca} onChange={e => setBusca(e.target.value)} className="w-64" />
        <Button variant="outline" onClick={() => setEditando(v => !v)}><Pencil className="mr-2 h-4 w-4" />{editando ? "Fechar edição" : "Editar e-mail"}</Button>
        <Button disabled={!!progresso || !texto} onClick={() => enviar(prontas)}><Send className="mr-2 h-4 w-4" />Enviar para todas ({prontas.length})</Button></div>
    </CardHeader>
    <CardContent className="overflow-x-auto">
      {progresso && <p className="mb-2 text-sm font-medium text-primary">{progresso}</p>}
      {editando && texto && <div className="mb-4 space-y-3 rounded-md border p-3">
        <p className="text-xs text-muted-foreground">Vale para os envios desta aba. Use {"{{empresa}}"}, {"{{contrato}}"}, {"{{portal_usuario}}"}, {"{{portal_senha_inicial}}"} e {"{{responsavel_contrato}}"}; o manual do Portal vai anexado.</p>
        <div><Label htmlFor="pa-assunto">Assunto</Label><Input id="pa-assunto" value={texto.assunto} onChange={e => setTexto({ ...texto, assunto: e.target.value })} /></div>
        <div><Label htmlFor="pa-corpo">Texto do e-mail</Label><Textarea id="pa-corpo" rows={14} value={texto.corpo} onChange={e => setTexto({ ...texto, corpo: e.target.value })} /></div>
        <div><Label htmlFor="pa-fech">Texto acima da assinatura</Label><Textarea id="pa-fech" rows={3} value={texto.fechamento} onChange={e => setTexto({ ...texto, fechamento: e.target.value })} /></div>
      </div>}
      <Table>
        <TableHeader><TableRow><TableHead>Empresa</TableHead><TableHead>Contrato</TableHead><TableHead>Usuário</TableHead><TableHead>Senha</TableHead><TableHead>E-mail de destino</TableHead><TableHead>E-mail do Portal</TableHead><TableHead className="text-right">Ações</TableHead></TableRow></TableHeader>
        <TableBody>
          {(acessos.isLoading || empresas.isLoading) && <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">Carregando...</TableCell></TableRow>}
          {!empresas.isLoading && !linhas.length && <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">Nenhuma empresa encontrada.</TableCell></TableRow>}
          {linhas.map(({ a, e, destino }) => { const l = a?.rastreamento_id ? leituras.data?.get(a.rastreamento_id) : null; const visto = descreverLeituraEmail(l);
            return <TableRow key={e.id}>
              <TableCell className="font-medium">{e.nome}</TableCell>
              <TableCell>{e.codigo_contrato ?? "—"}</TableCell>
              <TableCell>{a?.usuario || <span className="text-muted-foreground">—</span>}</TableCell>
              <TableCell>{!a ? <span className="text-muted-foreground">—</span> : <><span className="font-mono">{visiveis.has(a.id) ? a.senha_inicial : "••••••"}</span>
                <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={visiveis.has(a.id) ? "Ocultar senha" : "Mostrar senha"} onClick={() => alternar(a.id)}>{visiveis.has(a.id) ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}</Button></>}</TableCell>
              <TableCell className="max-w-[240px] truncate text-xs" title={destino}>{destino || <span className="text-muted-foreground">Sem e-mail</span>}</TableCell>
              <TableCell>{!a?.enviado_em ? <Badge variant="secondary">Não enviado</Badge> : <div className="space-y-0.5 text-xs">
                <p>Enviado em {formatarEnvioRelatorio(a.enviado_em)}</p>
                {visto ? <p className="flex items-center gap-1 font-medium text-primary" title={avisoLeituraEmail(l) ?? undefined}><Eye className="h-3.5 w-3.5" />{visto}</p> : <p className="text-muted-foreground">Abertura não registrada</p>}</div>}</TableCell>
              <TableCell className="text-right whitespace-nowrap">
                <Button variant="ghost" size="icon" aria-label={`Preencher acesso de ${e.nome}`} onClick={() => setForm({ id: a?.id, empresa_id: e.id, usuario: a?.usuario ?? "", senha_inicial: a?.senha_inicial ?? "", email_destino: destino })}><Pencil className="h-4 w-4" /></Button>
                {a?.usuario && destino && <Button variant="ghost" size="icon" aria-label={`Enviar e-mail do Portal para ${e.nome}`} disabled={!!progresso || enviando.has(e.id)} onClick={() => enviar([{ id: e.id, nome: e.nome }])}><Send className="h-4 w-4 text-primary" /></Button>}
                {a && <Button variant="ghost" size="icon" aria-label="Excluir acesso" onClick={() => { if (window.confirm(`Apagar usuário e senha de ${e.nome}?`)) excluir.mutate(a.id); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>}
              </TableCell>
            </TableRow>; })}
        </TableBody>
      </Table>
    </CardContent>
    {form && <Dialog open onOpenChange={o => !o && setForm(null)}><DialogContent className="max-h-[90vh] overflow-y-auto">
      <DialogHeader><DialogTitle>Acesso — {nomes.get(form.empresa_id)?.nome}</DialogTitle></DialogHeader>
      <div className="space-y-3">
        <div><Label htmlFor="pa-usuario">Usuário</Label><Input id="pa-usuario" value={form.usuario} onChange={e => setForm({ ...form, usuario: e.target.value })} /></div>
        <div><Label htmlFor="pa-senha">Senha inicial</Label><Input id="pa-senha" value={form.senha_inicial} onChange={e => setForm({ ...form, senha_inicial: e.target.value })} /></div>
        <p className="text-sm"><span className="text-muted-foreground">E-mail de destino (Movimentações): </span>{form.email_destino || "Sem e-mail"}</p>
        <p className="text-xs text-muted-foreground">Peça para a empresa trocar a senha no primeiro acesso.</p>
        <div className="rounded-md border p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium">E-mail que será enviado</p>
            <Button variant="outline" size="sm" onClick={() => setEmailAberto(v => !v)}>{emailAberto ? "Fechar edição" : "Editar e-mail"}</Button>
          </div>
          {emailAberto && texto && <div className="mt-3 space-y-3">
            <p className="text-xs text-muted-foreground">Vale para os envios desta aba. Use {"{{empresa}}"}, {"{{contrato}}"}, {"{{portal_usuario}}"}, {"{{portal_senha_inicial}}"} e {"{{responsavel_contrato}}"}; o manual do Portal vai anexado.</p>
            <div><Label htmlFor="pa-dlg-assunto">Assunto</Label><Input id="pa-dlg-assunto" value={texto.assunto} onChange={e => setTexto({ ...texto, assunto: e.target.value })} /></div>
            <div><Label htmlFor="pa-dlg-corpo">Texto do e-mail</Label><Textarea id="pa-dlg-corpo" rows={10} value={texto.corpo} onChange={e => setTexto({ ...texto, corpo: e.target.value })} /></div>
            <div><Label htmlFor="pa-dlg-fech">Texto acima da assinatura</Label><Textarea id="pa-dlg-fech" rows={3} value={texto.fechamento} onChange={e => setTexto({ ...texto, fechamento: e.target.value })} /></div>
          </div>}
        </div>
      </div>
      <DialogFooter><Button variant="outline" onClick={() => setForm(null)}>Cancelar</Button><Button disabled={salvar.isPending} onClick={() => salvar.mutate(form)}>Salvar</Button></DialogFooter>
    </DialogContent></Dialog>}
  </Card>;
}
