import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Eye, EyeOff, KeyRound, Paperclip, Pencil, Send, Trash2, X } from "lucide-react";
import { validarArquivosPortal, anexoEnviavelPortal, EXTENSOES_ENVIO_PORTAL, TIPOS_ANEXOS_PORTAL, type AnexoPortal } from "../../../supabase/functions/_shared/portal-email-anexos";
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
import { validarCopiaPortal } from "../../../supabase/functions/_shared/portal-email-cc";

type Acesso = { id: string; empresa_id: string; usuario: string; senha_inicial: string; email_destino: string | null; cc: string; rastreamento_id: string | null; enviado_em: string | null };
type Empresa = { id: string; nome: string; codigo_contrato: string | null; email_empresa: string | null };
type Form = { id?: string; empresa_id: string; usuario: string; senha_inicial: string; email_destino: string; cc: string };
const EMAIL_RE = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

export function AcessosPortal({ somenteLeitura = false }: { somenteLeitura?: boolean }) {
  const qc = useQueryClient();
  const [busca, setBusca] = useState("");
  const [visiveis, setVisiveis] = useState<Set<string>>(new Set());
  const [form, setForm] = useState<Form | null>(null);
  const [texto, setTexto] = useState<{ assunto: string; corpo: string; fechamento: string; fonte: string } | null>(null);
  const [editando, setEditando] = useState(false);
  const [enviando, setEnviando] = useState<Set<string>>(new Set());
  const [progresso, setProgresso] = useState("");
  const [salvandoAnexos, setSalvandoAnexos] = useState(false);
  const [abrindo, setAbrindo] = useState("");
  const bucketAnexos = supabase.storage.from("portal-email-anexos");
  // Storage keys reject "%", so names with spaces/accents are stored base64url-encoded.
  const codificarNome = (nome: string) => btoa(String.fromCharCode(...new TextEncoder().encode(nome))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const nomeDoCaminho = (path: string) => {
    const resto = path.slice(38);
    if (!resto.startsWith("b64-")) return decodeURIComponent(resto);
    const b = atob(resto.slice(4).replace(/-/g, "+").replace(/_/g, "/"));
    return new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0)));
  };
  const listarAnexos = async () => {
    const { data, error } = await bucketAnexos.list("", { limit: 100, sortBy: { column: "created_at", order: "asc" } });
    if (error) throw error;
    return (data ?? []).filter(a => a.id).map(a => ({ path: a.name, name: nomeDoCaminho(a.name), size: Number(a.metadata?.size ?? 0) }));
  };
  const anexosSalvos = useQuery({ queryKey: ["portal-email-anexos"], queryFn: listarAnexos, refetchOnWindowFocus: true, refetchInterval: 30_000 });
  const anexos = anexosSalvos.data ?? [];
  const inputAnexos = useRef<HTMLInputElement>(null);
  const adicionarAnexos = async (novos: File[]) => {
    setSalvandoAnexos(true);
    try {
      const recusados = novos.filter(a => !anexoEnviavelPortal(a.name));
      if (recusados.length) throw new Error(`O e-mail do Portal aceita somente PDF, Excel, PNG e JPG. Não adicionado: ${recusados.map(a => a.name).join(", ")}.`);
      const atuais = await listarAnexos();
      validarArquivosPortal([...atuais.map(a => ({ nome: a.name, tamanho: a.size })), ...novos.map(a => ({ nome: a.name, tamanho: a.size }))]);
      for (const arquivo of novos) {
        const extensao = arquivo.name.split(".").pop()?.toLowerCase() ?? "";
        const { error } = await bucketAnexos.upload(`${crypto.randomUUID()}__b64-${codificarNome(arquivo.name)}`, arquivo, { contentType: TIPOS_ANEXOS_PORTAL[extensao], upsert: false });
        if (error) throw error;
      }
      toast.success("Anexos salvos");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar os anexos."); }
    finally { await qc.invalidateQueries({ queryKey: ["portal-email-anexos"] }); setSalvandoAnexos(false); }
  };
  const removerAnexo = async (arquivo: { path: string; name: string }) => {
    if (!window.confirm(`Remover ${arquivo.name} dos anexos compartilhados do Portal?`)) return;
    setSalvandoAnexos(true);
    try {
      const { error } = await bucketAnexos.remove([arquivo.path]);
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["portal-email-anexos"] });
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível remover o anexo."); }
    finally { setSalvandoAnexos(false); }
  };
  // Tipos que o navegador mostra na tela; os demais são baixados com o nome original.
  const ABRE_EM_ABA = new Set(["pdf", "png", "jpg", "jpeg", "txt"]);
  const abrirArquivo = async (nome: string, baixar: () => Promise<Blob>) => {
    const aba = ABRE_EM_ABA.has(nome.split(".").pop()?.toLowerCase() ?? "") ? window.open("", "_blank") : null;
    setAbrindo(nome);
    try {
      const url = URL.createObjectURL(await baixar());
      if (aba) aba.location.href = url;
      else { const a = document.createElement("a"); a.href = url; a.download = nome; a.click(); }
      setTimeout(() => URL.revokeObjectURL(url), 120_000);
    } catch (e) {
      aba?.close();
      toast.error(e instanceof Error ? e.message : "Não foi possível abrir o arquivo.");
    } finally { setAbrindo(""); }
  };
  const abrirAnexo = (arquivo: { path: string; name: string }) => abrirArquivo(arquivo.name, async () => {
    const { data, error } = await bucketAnexos.download(arquivo.path);
    if (error || !data) throw new Error("Não foi possível abrir o anexo.");
    return data;
  });
  const abrirManual = () => abrirArquivo("Manual_Portal_Samel.pdf", async () => {
    const { data, error } = await supabase.storage.from("manual-portal").download("Manual_Portal_Samel.pdf");
    if (error || !data) throw new Error("Não foi possível abrir o manual.");
    return data;
  });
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
    const { data, error } = await supabase.from("portal_acessos").select("id, empresa_id, usuario, senha_inicial, email_destino, cc, rastreamento_id, enviado_em");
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

  // Contrato em grupo: o envio sai uma vez só, pelo contrato principal, com os acessos de todo o grupo.
  const grupos = useQuery({ queryKey: ["portal-acessos-grupos"], queryFn: async () => {
    const { data, error } = await supabase.from("grupos_financeiros_contratos").select("empresa_id, grupo_id, grupos_financeiros!inner(contrato_principal_empresa_id, nome_grupo)").eq("ativo", true);
    if (error) throw error;
    return (data ?? []) as unknown as { empresa_id: string; grupo_id: string; grupos_financeiros: { contrato_principal_empresa_id: string | null; nome_grupo: string } }[];
  }});
  const envioDe = useMemo(() => {
    const ativas = new Set((empresas.data ?? []).map(e => e.id));
    const porGrupo = new Map<string, { principal: string | null; nome: string; ids: string[] }>();
    for (const g of grupos.data ?? []) {
      if (!ativas.has(g.empresa_id)) continue;
      const v = porGrupo.get(g.grupo_id) ?? { principal: g.grupos_financeiros.contrato_principal_empresa_id, nome: g.grupos_financeiros.nome_grupo, ids: [] };
      v.ids.push(g.empresa_id); porGrupo.set(g.grupo_id, v);
    }
    const mapa = new Map<string, { principal: string; nome: string; total: number }>();
    for (const v of porGrupo.values()) {
      if (v.ids.length < 2) continue;
      const ordenados = [...v.ids].sort((x, y) => String((empresas.data ?? []).find(e => e.id === x)?.codigo_contrato ?? "").localeCompare(String((empresas.data ?? []).find(e => e.id === y)?.codigo_contrato ?? ""), "pt-BR", { numeric: true }));
      const principal = v.principal && v.ids.includes(v.principal) ? v.principal : ordenados[0];
      for (const id of v.ids) mapa.set(id, { principal, nome: v.nome, total: v.ids.length });
    }
    return mapa;
  }, [grupos.data, empresas.data]);
  const nomes = useMemo(() => new Map((empresas.data ?? []).map(e => [e.id, e])), [empresas.data]);
  const linhas = useMemo(() => {
    const t = busca.trim().toLowerCase();
    const porEmpresa = new Map((acessos.data ?? []).map(a => [a.empresa_id, a]));
    return (empresas.data ?? []).map(e => {
      const a = porEmpresa.get(e.id) ?? null;
      const padrao = destinos.data?.get(e.id) || e.email_empresa || "";
      return { e, a, padrao, destino: a?.email_destino?.trim() || padrao };
    })
      .filter(({ a, e, destino }) => !t || [e.nome, e.codigo_contrato, a?.usuario, destino].some(v => v?.toLowerCase().includes(t)));
  }, [acessos.data, empresas.data, destinos.data, busca]);

  const salvar = useMutation({ mutationFn: async (f: Form) => {
    const usuario = f.usuario.trim();
    const senha = f.senha_inicial.trim();
    const email = f.email_destino.trim();
    const cc = validarCopiaPortal(f.cc).join(", ");
    if ((usuario && !senha) || (!usuario && senha)) throw new Error("Preencha usuário e senha.");
    if (!usuario && !email) throw new Error("Preencha usuário e senha ou um e-mail de destino.");
    if (email) {
      const partes = email.split(/[,;\s]+/).map(s => s.trim()).filter(Boolean);
      if (!partes.length || partes.some(p => !EMAIL_RE.test(p))) throw new Error("Informe um e-mail de destino válido.");
    }
    const padrao = destinos.data?.get(f.empresa_id) || nomes.get(f.empresa_id)?.email_empresa || "";
    const emailSalvo = email && email !== padrao ? email : null;
    const { data: u } = await supabase.auth.getUser();
    const dados = { empresa_id: f.empresa_id, usuario, senha_inicial: senha, email_destino: emailSalvo, cc, atualizado_em: new Date().toISOString(), atualizado_por: u.user?.id ?? null };
    const { error } = f.id ? await supabase.from("portal_acessos").update(dados).eq("id", f.id) : await supabase.from("portal_acessos").insert(dados);
    if (error) throw new Error(error.code === "23505" ? "Essa empresa já tem acesso cadastrado." : error.message);
  }, onSuccess: () => { toast.success("Acesso salvo"); setForm(null); qc.invalidateQueries({ queryKey: ["portal-acessos"] }); }, onError: (e: Error) => toast.error(e.message) });
  const excluir = useMutation({ mutationFn: async (id: string) => { const { error } = await supabase.from("portal_acessos").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["portal-acessos"] }), onError: (e: Error) => toast.error(e.message) });

  const enviarUma = async (empresaId: string, arquivos: AnexoPortal[]) => {
    if (!texto) throw new Error("Texto do e-mail não carregado");
    const { data, error } = await supabase.functions.invoke("enviar-acesso-portal", { body: { empresa_id: empresaId, ...texto, anexos: arquivos } });
    if (error) {
      // Show the function's own message instead of the generic "non-2xx" text.
      const ctx = (error as { context?: Response }).context;
      let msg = "";
      try { msg = ctx ? ((await ctx.clone().json()) as { error?: string })?.error ?? "" : ""; } catch { /* corpo sem JSON */ }
      throw new Error(msg || "Não foi possível enviar o e-mail.");
    }
    if (data?.error) throw new Error(data.error);
  };
  const enviar = async (alvos: { id: string; nome: string }[]) => {
    if (anexosSalvos.isError || anexosSalvos.isPending || salvandoAnexos) { toast.error("Aguarde o carregamento dos anexos antes de enviar."); return; }
    const naoEnviaveis = anexos.filter(a => !anexoEnviavelPortal(a.name));
    if (naoEnviaveis.length) { toast.error("Anexo não aceito no envio", { description: `O e-mail do Portal aceita somente PDF, Excel, PNG e JPG. Remova ou substitua: ${naoEnviaveis.map(a => a.name).join(", ")}. Nenhum e-mail foi enviado.` }); return; }
    if (!alvos.length) { toast.error("Nenhuma empresa com usuário, senha e e-mail preenchidos."); return; }
    const resumoAnexos = `\nAnexos: Manual_Portal_Samel.pdf${anexos.length ? `, ${anexos.map(a => a.name).join(", ")}` : ""}.`;
    if (!window.confirm((alvos.length === 1 ? `Enviar o e-mail do Portal para ${alvos[0].nome}?` : `Enviar o e-mail do Portal para ${alvos.length} empresas?`) + resumoAnexos)) return;
    setProgresso("Preparando anexos...");
    let arquivos: AnexoPortal[];
    try {
      arquivos = await Promise.all(anexos.map(async arquivo => {
        const { data, error } = await bucketAnexos.download(arquivo.path);
        if (error || !data) throw new Error("Não foi possível carregar o anexo.");
        const bytes = new Uint8Array(await data.arrayBuffer());
        let binario = "";
        for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        return { nome: arquivo.name, base64: btoa(binario) };
      }));
    } catch { setProgresso(""); toast.error("Não foi possível carregar os anexos salvos. Nenhum e-mail foi enviado."); return; }
    setEnviando(new Set(alvos.map(a => a.id)));
    let ok = 0; const falhas: string[] = [];
    for (const [i, a] of alvos.entries()) {
      setProgresso(`Enviando ${i + 1} de ${alvos.length}...`);
      try { await enviarUma(a.id, arquivos); ok++; } catch (e) { falhas.push(`${a.nome}: ${e instanceof Error ? e.message : e}`); }
      setEnviando(s => { const n = new Set(s); n.delete(a.id); return n; });
    }
    setProgresso("");
    qc.invalidateQueries({ queryKey: ["portal-acessos"] });
    if (ok) toast.success(`${ok} e-mail(s) enviado(s)`);
    if (falhas.length) toast.error(`${falhas.length} não enviado(s)`, { description: falhas.slice(0, 5).join("\n") });
  };
  const alvoDe = (id: string, nome: string) => { const g = envioDe.get(id); return g ? { id: g.principal, nome: `${nomes.get(g.principal)?.nome ?? nome} (grupo ${g.nome}, ${g.total} contratos)` } : { id, nome }; };
  const prontas = [...new Map(linhas.filter(l => l.a?.usuario && l.a?.senha_inicial && l.destino && !l.a?.enviado_em).map(l => alvoDe(l.e.id, l.e.nome)).map(a => [a.id, a])).values()];
  const alternar = (id: string) => setVisiveis(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  return <Card>
    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
      <div><CardTitle className="flex items-center gap-2 text-base"><KeyRound className="h-4 w-4 text-primary" />Acessos do Portal</CardTitle>
        <CardDescription>{somenteLeitura ? "Todas as empresas ativas, somente para consultar: usuário, senha, e-mail de destino e se a empresa abriu o e-mail." : "Todas as empresas ativas. Preencha usuário e senha de cada contrato; o e-mail de destino é o mesmo do envio de Movimentações."}</CardDescription></div>
      <div className="flex flex-wrap gap-2"><Input placeholder="Empresa, contrato ou usuário..." value={busca} onChange={e => setBusca(e.target.value)} className="w-64" />
        {!somenteLeitura && <Button variant="outline" onClick={() => setEditando(v => !v)}><Pencil className="mr-2 h-4 w-4" />{editando ? "Fechar edição" : "Editar e-mail"}</Button>}
        {!somenteLeitura && <Button disabled={!!progresso || !texto || grupos.isPending || salvandoAnexos || anexosSalvos.isPending || anexosSalvos.isError} onClick={() => enviar(prontas)}><Send className="mr-2 h-4 w-4" />Enviar para todas ({prontas.length})</Button>}</div>
    </CardHeader>
    <CardContent className="overflow-x-auto">
      <section className="mb-4 space-y-2 border-b pb-4" aria-label="Anexos do e-mail do Portal">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h3 className="text-sm font-medium">Anexos do e-mail</h3><p className="text-xs text-muted-foreground">Até 10 arquivos adicionais em PDF, Excel, PNG ou JPG, somando 10 MB. Enviados junto ao manual para cada empresa selecionada. Anexos salvos e compartilhados entre Administrador, Cadastro e Administradoras. Cada arquivo pode ser aberto{somenteLeitura ? "." : " ou removido."}</p></div>
          {!somenteLeitura && <Button variant="outline" disabled={!!progresso || salvandoAnexos || anexosSalvos.isPending || anexosSalvos.isError} onClick={() => inputAnexos.current?.click()}><Paperclip className="mr-2 h-4 w-4" />Adicionar anexos</Button>}
          {!somenteLeitura && <Input ref={inputAnexos} type="file" multiple accept={EXTENSOES_ENVIO_PORTAL.map(e => `.${e}`).join(",")} className="hidden" aria-label="Selecionar anexos do Portal" onChange={e => { adicionarAnexos(Array.from(e.target.files ?? [])); e.target.value = ""; }} />}
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs"><Paperclip className="h-3.5 w-3.5 shrink-0" />Manual_Portal_Samel.pdf<Badge variant="secondary">Incluído</Badge><Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" disabled={!!abrindo} aria-label="Abrir manual do Portal" title="Abrir manual do Portal" onClick={abrirManual}><ExternalLink className="h-3.5 w-3.5" /></Button></span>
          {anexos.map((a, i) => <span key={`${a.name}-${i}`} className="inline-flex max-w-full items-center gap-2 rounded-md border px-3 py-1.5 text-xs"><Paperclip className="h-3.5 w-3.5 shrink-0" /><span className="min-w-0 break-all">{a.name} ({(a.size / 1024).toFixed(0)} KB)</span>{!anexoEnviavelPortal(a.name) && <Badge variant="destructive">Formato não aceito no envio</Badge>}<Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" disabled={!!abrindo} aria-label={`Abrir anexo ${a.name}`} title={`Abrir anexo ${a.name}`} onClick={() => abrirAnexo(a)}><ExternalLink className="h-3.5 w-3.5" /></Button>{!somenteLeitura && <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" disabled={!!progresso || salvandoAnexos} aria-label={`Remover anexo ${a.name}`} title={`Remover anexo ${a.name}`} onClick={() => removerAnexo(a)}><X className="h-3.5 w-3.5" /></Button>}</span>)}
        </div>
        {anexosSalvos.isPending && <p className="text-xs text-muted-foreground">Carregando anexos...</p>}
        {salvandoAnexos && <p className="text-xs text-muted-foreground">Salvando anexos...</p>}
        {anexosSalvos.isError && <div className="flex items-center gap-2 text-sm text-destructive">Não foi possível carregar os anexos.<Button variant="outline" size="sm" onClick={() => anexosSalvos.refetch()}>Tentar novamente</Button></div>}
      </section>
      {progresso && <p className="mb-2 text-sm font-medium text-primary">{progresso}</p>}
      {editando && texto && <div className="mb-4 space-y-3 rounded-md border p-3">
        <p className="text-xs text-muted-foreground">Vale para os envios desta aba. Use {"{{empresa}}"}, {"{{contrato}}"}, {"{{portal_usuario}}"}, {"{{portal_senha_inicial}}"} e {"{{responsavel_contrato}}"}; o manual do Portal vai anexado.</p>
        <div><Label htmlFor="pa-assunto">Assunto</Label><Input id="pa-assunto" value={texto.assunto} onChange={e => setTexto({ ...texto, assunto: e.target.value })} /></div>
        <div><Label htmlFor="pa-corpo">Texto do e-mail</Label><Textarea id="pa-corpo" rows={14} value={texto.corpo} onChange={e => setTexto({ ...texto, corpo: e.target.value })} /></div>
        <div><Label htmlFor="pa-fech">Texto acima da assinatura</Label><Textarea id="pa-fech" rows={3} value={texto.fechamento} onChange={e => setTexto({ ...texto, fechamento: e.target.value })} /></div>
      </div>}
      <Table>
        <TableHeader><TableRow><TableHead>Empresa</TableHead><TableHead>Contrato</TableHead><TableHead>Usuário</TableHead><TableHead>Senha</TableHead><TableHead>E-mail de destino</TableHead><TableHead>E-mail do Portal</TableHead>{!somenteLeitura && <TableHead className="text-right">Ações</TableHead>}</TableRow></TableHeader>
        <TableBody>
          {(acessos.isLoading || empresas.isLoading) && <TableRow><TableCell colSpan={somenteLeitura ? 6 : 7} className="text-center text-muted-foreground">Carregando...</TableCell></TableRow>}
          {!empresas.isLoading && !linhas.length && <TableRow><TableCell colSpan={somenteLeitura ? 6 : 7} className="text-center text-muted-foreground">Nenhuma empresa encontrada.</TableCell></TableRow>}
          {linhas.map(({ a, e, destino }) => { const l = a?.rastreamento_id ? leituras.data?.get(a.rastreamento_id) : null; const visto = descreverLeituraEmail(l);
            return <TableRow key={e.id}>
              <TableCell className="font-medium">{e.nome}{envioDe.has(e.id) && <p className="text-xs font-normal text-muted-foreground">Grupo {envioDe.get(e.id)!.nome}: um único e-mail com todos os acessos</p>}</TableCell>
              <TableCell>{e.codigo_contrato ?? "—"}</TableCell>
              <TableCell>{a?.usuario || <span className="text-muted-foreground">—</span>}</TableCell>
              <TableCell>{!a?.senha_inicial ? <span className="text-muted-foreground">—</span> : <><span className="font-mono">{visiveis.has(a.id) ? a.senha_inicial : "••••••"}</span>
                <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={visiveis.has(a.id) ? "Ocultar senha" : "Mostrar senha"} onClick={() => alternar(a.id)}>{visiveis.has(a.id) ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}</Button></>}</TableCell>
              <TableCell className="max-w-[240px] text-xs"><p className="truncate" title={destino}>{destino || <span className="text-muted-foreground">Sem e-mail</span>}</p>{a?.cc && <p className="truncate text-muted-foreground" title={a.cc}>Cc: {a.cc}</p>}</TableCell>
              <TableCell>{!a?.enviado_em ? <Badge variant="secondary">Não enviado</Badge> : <div className="space-y-0.5 text-xs">
                <p>Enviado em {formatarEnvioRelatorio(a.enviado_em)}</p>
                {visto ? <p className="flex items-center gap-1 font-medium text-primary" title={avisoLeituraEmail(l) ?? undefined}><Eye className="h-3.5 w-3.5" />{visto}</p> : <p className="text-muted-foreground">Abertura não registrada</p>}</div>}</TableCell>
              {!somenteLeitura && <TableCell className="text-right whitespace-nowrap">
                <Button variant="ghost" size="icon" aria-label={`Preencher acesso de ${e.nome}`} onClick={() => setForm({ id: a?.id, empresa_id: e.id, usuario: a?.usuario ?? "", senha_inicial: a?.senha_inicial ?? "", email_destino: destino, cc: a?.cc ?? "" })}><Pencil className="h-4 w-4" /></Button>
                {a?.usuario && a?.senha_inicial && destino && <Button variant="ghost" size="icon" aria-label={`Enviar e-mail do Portal para ${e.nome}`} disabled={!!progresso || salvandoAnexos || anexosSalvos.isPending || anexosSalvos.isError || enviando.has(e.id)} onClick={() => enviar([alvoDe(e.id, e.nome)])}><Send className="h-4 w-4 text-primary" /></Button>}
                {a && <Button variant="ghost" size="icon" aria-label="Excluir acesso" onClick={() => { if (window.confirm(`Apagar usuário e senha de ${e.nome}?`)) excluir.mutate(a.id); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>}
              </TableCell>}
            </TableRow>; })}
        </TableBody>
      </Table>
    </CardContent>
    {form && <Dialog open onOpenChange={o => !o && setForm(null)}><DialogContent>
      <DialogHeader><DialogTitle>Acesso — {nomes.get(form.empresa_id)?.nome}</DialogTitle></DialogHeader>
      <div className="space-y-3">
        <div><Label htmlFor="pa-usuario">Usuário</Label><Input id="pa-usuario" value={form.usuario} onChange={e => setForm({ ...form, usuario: e.target.value })} /></div>
        <div><Label htmlFor="pa-senha">Senha inicial</Label><Input id="pa-senha" value={form.senha_inicial} onChange={e => setForm({ ...form, senha_inicial: e.target.value })} /></div>
        <div>
          <Label htmlFor="pa-email">E-mail de destino</Label>
          <Input id="pa-email" value={form.email_destino} onChange={e => setForm({ ...form, email_destino: e.target.value })} placeholder="Separe mais de um e-mail com vírgula" />
          <p className="mt-1 text-xs text-muted-foreground">Deixe vazio para usar o e-mail de Movimentações.</p>
        </div>
        <div>
          <Label htmlFor="pa-cc">Com cópia (Cc)</Label>
          <Input id="pa-cc" value={form.cc} onChange={e => setForm({ ...form, cc: e.target.value })} placeholder="Separe mais de um e-mail com vírgula" />
          <p className="mt-1 text-xs text-muted-foreground">Opcional. Recebe uma cópia visível do e-mail com os dados de acesso.{envioDe.has(form.empresa_id) && " Em grupos, vale o Cc do contrato principal."}</p>
        </div>
        <p className="text-xs text-muted-foreground">Peça para a empresa trocar a senha no primeiro acesso.</p>
      </div>
      <DialogFooter><Button variant="outline" onClick={() => setForm(null)}>Cancelar</Button><Button disabled={salvar.isPending} onClick={() => salvar.mutate(form)}>Salvar</Button></DialogFooter>
    </DialogContent></Dialog>}
  </Card>;
}
