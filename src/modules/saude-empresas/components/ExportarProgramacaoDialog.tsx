import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, FileDown, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import samelLogo from "@/assets/samel-logo.png.asset.json";
import type { ProgramacaoAnualItem, SecaoProgramacaoAnual } from "../lib/programacao-anual";
import {
  carregarLogo, gerarDocx, gerarPdf, montarDocumentoExportacao, moverItem, nomeArquivoExportacao,
  TITULO_SECAO, type DocumentoExportacao, type ItemExportacao,
} from "../lib/programacao-exportacao";

interface Props {
  secao: SecaoProgramacaoAnual | null;
  ano: number;
  dados: ProgramacaoAnualItem[];
  onClose: () => void;
}

function baixar(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function ExportarProgramacaoDialog({ secao, ano, dados, onClose }: Props) {
  const [doc, setDoc] = useState<DocumentoExportacao | null>(null);
  const [formato, setFormato] = useState<"docx" | "pdf">("pdf");
  const [logoArquivo, setLogoArquivo] = useState<File | null>(null);
  const [gerando, setGerando] = useState(false);

  useEffect(() => {
    if (secao) { setDoc(montarDocumentoExportacao(dados, secao, ano)); setLogoArquivo(null); }
    else setDoc(null);
    // Prepara apenas ao abrir; edições do documento não alteram a programação salva.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secao, ano]);

  if (!secao || !doc) return null;
  const set = <K extends keyof DocumentoExportacao>(campo: K, valor: DocumentoExportacao[K]) =>
    setDoc((d) => d && { ...d, [campo]: valor });
  const setItem = (i: number, campo: keyof ItemExportacao, valor: string) =>
    setDoc((d) => d && { ...d, itens: d.itens.map((it, j) => j === i ? { ...it, [campo]: valor } : it) });

  const exportar = async () => {
    setGerando(true);
    try {
      let logo = null;
      try { logo = await carregarLogo(logoArquivo ?? samelLogo.url); } catch { logo = null; }
      const blob = formato === "docx" ? await gerarDocx(doc, logo) : await gerarPdf(doc, logo);
      baixar(blob, nomeArquivoExportacao(doc, formato));
      toast.success(`${formato === "docx" ? "Word" : "PDF"} gerado com sucesso.`);
    } catch (e) {
      toast.error("Não foi possível gerar o documento.");
      console.error(e);
    } finally { setGerando(false); }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && !gerando && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Exportar {TITULO_SECAO[secao]} — {ano}</DialogTitle>
          <DialogDescription>
            Personalize o documento antes de exportar. Estas mudanças valem só para o arquivo e não alteram a programação salva.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid md:grid-cols-[1fr_120px_140px] gap-3">
            <div className="space-y-1.5"><Label htmlFor="exp-titulo">Título principal</Label>
              <Input id="exp-titulo" value={doc.titulo} onChange={(e) => set("titulo", e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="exp-ano">Ano de referência</Label>
              <Input id="exp-ano" value={doc.ano} onChange={(e) => set("ano", e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="exp-cor">Cor principal</Label>
              <Input id="exp-cor" type="color" className="h-10 p-1" value={doc.corPrincipal} onChange={(e) => set("corPrincipal", e.target.value)} /></div>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label htmlFor="exp-cab">Cabeçalho</Label>
              <Input id="exp-cab" value={doc.cabecalho} onChange={(e) => set("cabecalho", e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="exp-rod">Rodapé</Label>
              <Input id="exp-rod" value={doc.rodape} onChange={(e) => set("rodape", e.target.value)} /></div>
          </div>
          <div className="space-y-1.5"><Label htmlFor="exp-intro">Texto introdutório</Label>
            <Textarea id="exp-intro" rows={2} value={doc.introducao} onChange={(e) => set("introducao", e.target.value)} /></div>
          <div className="grid md:grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label htmlFor="exp-obs">Observações</Label>
              <Textarea id="exp-obs" rows={2} value={doc.observacoes} onChange={(e) => set("observacoes", e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="exp-cont">Informações institucionais e contatos</Label>
              <Textarea id="exp-cont" rows={2} value={doc.contatos} onChange={(e) => set("contatos", e.target.value)} /></div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="exp-logo">Logotipo (opcional — substitui o logotipo Samel)</Label>
            <Input id="exp-logo" type="file" accept="image/png,image/jpeg"
              onChange={(e) => setLogoArquivo(e.target.files?.[0] ?? null)} />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold">Conteúdo e ordem dos meses</p>
            {doc.itens.map((item, i) => (
              <div key={item.chave} className="rounded-lg border p-3 grid gap-2 md:grid-cols-[140px_1fr_1fr_auto]">
                <div className="space-y-1">
                  <Input aria-label="Mês" value={item.mesRotulo} onChange={(e) => setItem(i, "mesRotulo", e.target.value)} />
                  <div className="flex gap-1">
                    <Input aria-label="Cor do mês" type="color" className="h-8 w-12 p-0.5" value={item.cor} onChange={(e) => setItem(i, "cor", e.target.value)} />
                    {secao === "campanhas" && <Input aria-label="Nome da cor" className="h-8" value={item.corNome} onChange={(e) => setItem(i, "corNome", e.target.value)} />}
                  </div>
                </div>
                <div className="space-y-1">
                  <Input aria-label="Tema" placeholder="Tema" value={item.tema} onChange={(e) => setItem(i, "tema", e.target.value)} />
                  <Input aria-label="Subtítulo" placeholder="Subtítulo (opcional)" value={item.subtitulo} onChange={(e) => setItem(i, "subtitulo", e.target.value)} />
                </div>
                <Textarea aria-label="Descrição" placeholder="Descrição (opcional)" rows={2} value={item.descricao} onChange={(e) => setItem(i, "descricao", e.target.value)} />
                <div className="flex md:flex-col gap-1">
                  <Button type="button" size="icon" variant="outline" aria-label="Subir" disabled={i === 0}
                    onClick={() => set("itens", moverItem(doc.itens, i, -1))}><ArrowUp className="h-4 w-4" /></Button>
                  <Button type="button" size="icon" variant="outline" aria-label="Descer" disabled={i === doc.itens.length - 1}
                    onClick={() => set("itens", moverItem(doc.itens, i, 1))}><ArrowDown className="h-4 w-4" /></Button>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold">Formato</p>
            <RadioGroup value={formato} onValueChange={(v) => setFormato(v as "docx" | "pdf")} className="flex gap-6">
              <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="pdf" /> PDF (pronto para enviar)</label>
              <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="docx" /> Word (.docx editável)</label>
            </RadioGroup>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={gerando}>Cancelar</Button>
          <Button onClick={() => void exportar()} disabled={gerando}>
            {gerando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : formato === "pdf" ? <FileDown className="mr-2 h-4 w-4" /> : <FileText className="mr-2 h-4 w-4" />}
            Exportar {formato === "pdf" ? "PDF" : "Word"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
