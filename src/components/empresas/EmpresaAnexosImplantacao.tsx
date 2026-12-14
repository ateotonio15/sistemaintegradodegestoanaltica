import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Upload, FileText, FileSpreadsheet, Download, Trash2, Paperclip, RefreshCw, Check, Eye, CalendarDays, UserRound } from "lucide-react";
import { formatDateBR } from "@/lib/date-utils";
import { gerarRelatoriosPortal } from "@/services/portalEmpresaRelatorios";
import { toast } from "sonner";

interface Props {
  empresaId: string;
  readOnly?: boolean;
  required?: boolean;
  contrato?: string | number | null;
}

export function EmpresaAnexosImplantacao({ empresaId, readOnly, required = true, contrato }: Props) {

  const qc = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [buscando, setBuscando] = useState(false);

  const buscarRelatorios = async () => {
    if (!contrato || !String(contrato).trim()) {
      toast.error("Preencha o CÓD. CONTRATO antes de buscar os relatórios.");
      return;
    }
    setBuscando(true);
    try {
      const arquivos = await gerarRelatoriosPortal(String(contrato).trim(), new AbortController().signal);
      for (const a of arquivos) {
        await handleUpload(new File([a.blob], a.nome_arquivo, { type: a.blob.type || (a.tipo === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet") }));
      }
      toast.success("Relatórios de vidas (PDF e Excel) anexados atualizados");
    } catch (e: any) {
      toast.error(e?.message || "Não foi possível buscar os relatórios do sistema.");
    } finally {
      setBuscando(false);
    }
  };

  const { data: anexos = [], isLoading, isError } = useQuery<any[]>({
    queryKey: ["empresa-anexos-impl", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("implantacao_anexos" as any)
        .select("id, tipo, nome_arquivo, storage_path, mime_type, created_at, uploaded_by")
        .eq("empresa_id", empresaId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data as any[]) ?? [];
    },
  });

  const autoresIds = Array.from(new Set(anexos.map((a) => a.uploaded_by).filter((id): id is string => typeof id === "string" && !!id))).sort();
  const { data: autores, isLoading: carregandoAutores } = useQuery({
    queryKey: ["implantacao-anexos-autores", autoresIds],
    enabled: autoresIds.length > 0,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_user_display_names", { _ids: autoresIds });
      if (error) throw error;
      return new Map((data ?? []).map((u) => [u.user_id, u.display_name]));
    },
  });

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `empresa/${empresaId}/implantacao/${Date.now()}-${safeName}`;
      const { error: upErr } = await supabase.storage
        .from("anexos-implantacao")
        .upload(path, file, { upsert: false, contentType: file.type });
      if (upErr) throw upErr;
      const { error: insErr } = await supabase
        .from("implantacao_anexos" as any)
        .insert({
          empresa_id: empresaId,
          tipo: "implantacao",
          nome_arquivo: file.name,
          storage_path: path,
          mime_type: file.type,
          tamanho_bytes: file.size,
          uploaded_by: u.user?.id,
        } as any);
      if (insErr) throw insErr;
      qc.invalidateQueries({ queryKey: ["empresa-anexos-impl", empresaId] });
      qc.invalidateQueries({ queryKey: ["recem-implantados-anexos"] });
    } catch (e: any) {
      console.error(e);
      toast.error(e.message || "Falha no upload");
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (a: any) => {
    const janela = window.open("", "_blank");
    if (janela) janela.opener = null;
    const { data: signed, error } = await supabase.storage
      .from("anexos-implantacao")
      .createSignedUrl(a.storage_path, 60);
    if (error || !signed?.signedUrl) {
      janela?.close();
      toast.error("Não foi possível abrir o arquivo");
      return;
    }
    if (janela) janela.location.href = signed.signedUrl;
    else toast.error("Permita abrir novas janelas para visualizar o PDF.");
  };

  const handleBaixar = async (a: any) => {
    const { data, error } = await supabase.storage.from("anexos-implantacao").download(a.storage_path);
    if (error || !data) {
      toast.error("Não foi possível baixar o arquivo");
      return;
    }
    const url = URL.createObjectURL(data);
    const link = document.createElement("a");
    link.href = url;
    link.download = a.nome_arquivo;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  };

  const handleDelete = async (a: any) => {
    if (!confirm(`Remover "${a.nome_arquivo}"?`)) return;
    try {
      await supabase.storage.from("anexos-implantacao").remove([a.storage_path]);
      await supabase.from("implantacao_anexos" as any).delete().eq("id", a.id);
      toast.success("Arquivo removido");
      qc.invalidateQueries({ queryKey: ["empresa-anexos-impl", empresaId] });
      qc.invalidateQueries({ queryKey: ["recem-implantados-anexos"] });
    } catch (e: any) {
      toast.error(e.message || "Falha ao remover");
    }
  };

  return (
    <div className="space-y-3 border-t border-border pt-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Paperclip className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold">Anexos da Implantação</h3>
          <Badge variant="outline" className="h-5 text-[10px]">
            {anexos.length}
          </Badge>
          {!readOnly && <span className="text-xs text-muted-foreground">
            (visíveis em Recém Implantados para o Financeiro)
          </span>}
        </div>
        {!readOnly && (
          <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="outline" className="h-8" disabled={buscando || uploading} onClick={buscarRelatorios}>
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${buscando ? "animate-spin" : ""}`} />
            {buscando ? "Buscando relatórios..." : "Buscar relatórios do sistema"}
          </Button>
          <label className="cursor-pointer">
            <input
              type="file"
              className="hidden"
              multiple
              disabled={uploading}
              onChange={async (e) => {
                const files = Array.from(e.target.files || []);
                for (const f of files) await handleUpload(f);
                e.target.value = "";
                if (files.length) toast.success("Arquivo(s) anexado(s)");
              }}
            />
            <Button asChild size="sm" variant="outline" className="h-8">
              <span>
                <Upload className="h-3.5 w-3.5 mr-1.5" />
                {uploading ? "Enviando..." : "Anexar arquivos"}
              </span>
            </Button>
          </label>
          </div>
        )}
      </div>

      {isLoading ? (
        <p className="text-xs text-muted-foreground">Carregando...</p>
      ) : isError ? (
        <p className="text-xs text-destructive">Não foi possível carregar os anexos da implantação.</p>
      ) : anexos.length === 0 ? (
        <div className={`rounded-lg border border-dashed ${required ? "border-destructive/40" : "border-muted-foreground/30"} bg-background/50 p-6 text-center`}>
          <FileText className="h-6 w-6 mx-auto mb-2 text-muted-foreground/60" />
          <p className="text-xs text-muted-foreground">
            {readOnly ? "Nenhum arquivo anexado." : required
              ? "Nenhum arquivo anexado. É obrigatório anexar pelo menos 1 arquivo para salvar."
              : "Nenhum arquivo anexado. Anexos são opcionais até preencher a Data de Implantação."}
          </p>
        </div>

      ) : (
        <div className="divide-y divide-border">
          {anexos.map((a) => {
            const nome = String(a.nome_arquivo || "");
            const isPdf = /\.pdf$/i.test(nome) || a.mime_type === "application/pdf";
            const isExcel = /\.xlsx?$/i.test(nome);
            const titulo = isPdf ? (/vidas/i.test(nome) ? "Relatório de Vidas" : "Documento PDF") : isExcel ? (/mensalidade/i.test(nome) ? "OPS - Mensalidades" : "Planilha Excel") : "Arquivo";
            const formato = isPdf ? "PDF" : isExcel ? "Excel (.xlsx)" : "Arquivo";
            return (
              <div key={a.id} className="flex items-start gap-3 py-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-primary" aria-hidden="true">
                  {isExcel ? <FileSpreadsheet className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <p className="text-xs font-medium text-muted-foreground">{titulo}</p>
                    <Badge variant="outline" className="text-[10px]">{formato}</Badge>
                  </div>
                  {!readOnly && (
                    <Button type="button" size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleDelete(a)} title="Remover">
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  )}
                </div>
                <p className="break-words text-sm font-medium [overflow-wrap:anywhere]">{nome}</p>
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 shrink-0" />Anexado em {formatDateBR(a.created_at)}</span>
                  <span className="flex min-w-0 items-start gap-1.5"><UserRound className="h-3.5 w-3.5 shrink-0" /><span className="break-words">Anexado por: {a.uploaded_by ? (autores?.get(a.uploaded_by) || (carregandoAutores ? "Carregando..." : "Não identificado")) : "Não informado"}</span></span>
                </div>
                <p className="flex items-center gap-1.5 text-xs text-primary"><Check className="h-3.5 w-3.5 shrink-0" />Relatório disponível</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {isPdf && (
                    <Button type="button" size="sm" variant="outline" onClick={() => handleDownload(a)}>
                      <Eye className="mr-1.5 h-4 w-4" />Visualizar PDF
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleBaixar(a)}
                  >
                    <Download className="mr-1.5 h-4 w-4" />{isPdf ? "Baixar PDF" : isExcel ? "Baixar Excel" : "Baixar"}
                  </Button>
                </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
