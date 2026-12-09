import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, KeyRound, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { descreverLeituraEmail, avisoLeituraEmail, type LeituraEmail } from "@/lib/email-leitura";
import { formatarEnvioRelatorio } from "@/lib/relatorio-envio-historico";

type Acesso = { id: string; empresa_id: string; usuario: string; senha_inicial: string; email_destino: string | null; rastreamento_id: string | null; enviado_em: string | null };
type Empresa = { id: string; nome: string; codigo_contrato: string | null };
type Form = { id?: string; empresa_id: string; usuario: string; senha_inicial: string; email_destino: string };

export function AcessosPortal() {
  const qc = useQueryClient();
  const [busca, setBusca] = useState("");
  const [visiveis, setVisiveis] = useState<Set<string>>(new Set());
  const [form, setForm] = useState<Form | null>(null);

  const empresas = useQuery({ queryKey: ["portal-acessos-empresas"], queryFn: async () => {
    const { data, error } = await supabase.from("empresas").select("id, nome, codigo_contrato").order("nome");
    if (error) throw error; return (data ?? []) as Empresa[];
  }});
  const acessos = useQuery({ queryKey: ["portal-acessos"], queryFn: async () => {
    const { data, error } = await supabase.from("portal_acessos").select("id, empresa_id, usuario, senha_inicial, email_destino, rastreamento_id, enviado_em");
    if (error) throw error; return (data ?? []) as Acesso[];
  }});
  const ids = (acessos.data ?? []).map(a => a.rastreamento_id).filter(Boolean) as string[];
  const leituras = useQuery({ queryKey: ["portal-acessos-leituras", ids], enabled: ids.length > 0, refetchInterval: 60_000, queryFn: async () => {
    const { data, error } = await supabase.from("email_rastreamentos").select("id, criado_em, aberto_em, aberto_vezes, cliques, ultimo_evento_em, suspeito, destinatarios").in("id", ids);
    if (error) throw error; return new Map((data ?? []).map(l => [l.id, l as LeituraEmail]));
  }});

  const nomes = useMemo(() => new Map((empresas.data ?? []).map(e => [e.id, e])), [empresas.data]);
  const linhas = useMemo(() => {
    const t = busca.trim().toLowerCase();
    return (acessos.data ?? []).map(a => ({ a, e: nomes.get(a.empresa_id) }))
      .filter(({ a, e }) => !t || [e?.nome, e?.codigo_contrato, a.usuario, a.email_destino].some(v => v?.toLowerCase().includes(t)))
      .sort((x, y) => (x.e?.nome ?? "").localeCompare(y.e?.nome ?? ""));
  }, [acessos.data, nomes, busca]);

  const salvar = useMutation({ mutationFn: async (f: Form) => {
    if (!f.empresa_id || !f.usuario.trim() || !f.senha_inicial.trim()) throw new Error("Preencha empresa, usuário e senha.");
    const { data: u } = await supabase.auth.getUser();
    const dados = { empresa_id: f.empresa_id, usuario: f.usuario.trim(), senha_inicial: f.senha_inicial.trim(), email_destino: f.email_destino.trim() || null, atualizado_em: new Date().toISOString(), atualizado_por: u.user?.id ?? null };
    const { error } = f.id ? await supabase.from("portal_acessos").update(dados).eq("id", f.id) : await supabase.from("portal_acessos").insert(dados);
    if (error) throw new Error(error.code === "23505" ? "Essa empresa já tem acesso cadastrado." : error.message);
  }, onSuccess: () => { toast.success("Acesso salvo"); setForm(null); qc.invalidateQueries({ queryKey: ["portal-acessos"] }); }, onError: (e: Error) => toast.error(e.message) });
  const excluir = useMutation({ mutationFn: async (id: string) => { const { error } = await supabase.from("portal_acessos").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["portal-acessos"] }), onError: (e: Error) => toast.error(e.message) });

  const comAcesso = new Set((acessos.data ?? []).map(a => a.empresa_id));
  const alternar = (id: string) => setVisiveis(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  return <Card>
    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
      <div><CardTitle className="flex items-center gap-2 text-base"><KeyRound className="h-4 w-4 text-primary" />Acessos do Portal</CardTitle>
        <CardDescription>Usuário e senha que vão no e-mail do Portal de Movimentações, e se a empresa viu o e-mail.</CardDescription></div>
      <div className="flex gap-2"><Input placeholder="Empresa, contrato ou usuário..." value={busca} onChange={e => setBusca(e.target.value)} className="w-64" />
        <Button onClick={() => setForm({ empresa_id: "", usuario: "", senha_inicial: "", email_destino: "" })}>Novo acesso</Button></div>
    </CardHeader>
    <CardContent className="overflow-x-auto">
      <Table>
        <TableHeader><TableRow><TableHead>Empresa</TableHead><TableHead>Contrato</TableHead><TableHead>Usuário</TableHead><TableHead>Senha</TableHead><TableHead>E-mail de destino</TableHead><TableHead>E-mail do Portal</TableHead><TableHead className="text-right">Ações</TableHead></TableRow></TableHeader>
        <TableBody>
          {acessos.isLoading && <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">Carregando...</TableCell></TableRow>}
          {!acessos.isLoading && !linhas.length && <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">Nenhum acesso cadastrado. Clique em "Novo acesso".</TableCell></TableRow>}
          {linhas.map(({ a, e }) => { const l = a.rastreamento_id ? leituras.data?.get(a.rastreamento_id) : null; const visto = descreverLeituraEmail(l);
            return <TableRow key={a.id}>
              <TableCell className="font-medium">{e?.nome ?? "—"}</TableCell>
              <TableCell>{e?.codigo_contrato ?? "—"}</TableCell>
              <TableCell>{a.usuario}</TableCell>
              <TableCell><span className="font-mono">{visiveis.has(a.id) ? a.senha_inicial : "••••••"}</span>
                <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={visiveis.has(a.id) ? "Ocultar senha" : "Mostrar senha"} onClick={() => alternar(a.id)}>{visiveis.has(a.id) ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}</Button></TableCell>
              <TableCell>{a.email_destino || "—"}</TableCell>
              <TableCell>{!a.enviado_em ? <Badge variant="secondary">Não enviado</Badge> : <div className="space-y-0.5 text-xs">
                <p>Enviado em {formatarEnvioRelatorio(a.enviado_em)}</p>
                {visto ? <p className="flex items-center gap-1 font-medium text-primary" title={avisoLeituraEmail(l) ?? undefined}><Eye className="h-3.5 w-3.5" />{visto}</p> : <p className="text-muted-foreground">Abertura não registrada</p>}</div>}</TableCell>
              <TableCell className="text-right whitespace-nowrap">
                <Button variant="ghost" size="icon" aria-label="Editar acesso" onClick={() => setForm({ id: a.id, empresa_id: a.empresa_id, usuario: a.usuario, senha_inicial: a.senha_inicial, email_destino: a.email_destino ?? "" })}><Pencil className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" aria-label="Excluir acesso" onClick={() => { if (window.confirm(`Excluir o acesso de ${e?.nome ?? "esta empresa"}?`)) excluir.mutate(a.id); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </TableCell>
            </TableRow>; })}
        </TableBody>
      </Table>
    </CardContent>
    {form && <Dialog open onOpenChange={o => !o && setForm(null)}><DialogContent>
      <DialogHeader><DialogTitle>{form.id ? "Editar acesso" : "Novo acesso"}</DialogTitle></DialogHeader>
      <div className="space-y-3">
        <div><Label>Empresa</Label><Select value={form.empresa_id} onValueChange={v => setForm({ ...form, empresa_id: v })} disabled={!!form.id}><SelectTrigger><SelectValue placeholder="Escolha a empresa" /></SelectTrigger>
          <SelectContent>{(empresas.data ?? []).filter(x => x.id === form.empresa_id || !comAcesso.has(x.id)).map(x => <SelectItem key={x.id} value={x.id}>{x.codigo_contrato ? `${x.codigo_contrato} — ` : ""}{x.nome}</SelectItem>)}</SelectContent></Select></div>
        <div><Label htmlFor="pa-usuario">Usuário</Label><Input id="pa-usuario" value={form.usuario} onChange={e => setForm({ ...form, usuario: e.target.value })} /></div>
        <div><Label htmlFor="pa-senha">Senha inicial</Label><Input id="pa-senha" value={form.senha_inicial} onChange={e => setForm({ ...form, senha_inicial: e.target.value })} /></div>
        <div><Label htmlFor="pa-email">E-mail de destino</Label><Input id="pa-email" type="email" value={form.email_destino} onChange={e => setForm({ ...form, email_destino: e.target.value })} /></div>
        <p className="text-xs text-muted-foreground">Peça para a empresa trocar a senha no primeiro acesso.</p>
      </div>
      <DialogFooter><Button variant="outline" onClick={() => setForm(null)}>Cancelar</Button><Button disabled={salvar.isPending} onClick={() => salvar.mutate(form)}>Salvar</Button></DialogFooter>
    </DialogContent></Dialog>}
  </Card>;
}
