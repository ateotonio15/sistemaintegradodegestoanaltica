import { useRef, useState } from 'react';
import { Download, Loader2, ShieldCheck, FileSpreadsheet, AlertTriangle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { nomeArquivoBI, type EscopoBI } from '@/lib/plantao-bi';
import type { DocumentoBI } from '@/lib/plantao-bi/documento';
import { gerarExcelBI } from '@/lib/plantao-bi/excel';
export function ExportarBIDialog({open,onOpenChange,escopo,versao}:{open:boolean;onOpenChange:(open:boolean)=>void;escopo:EscopoBI;versao:'completo'|'gerencial'}){
  const [loading,setLoading]=useState(false),[doc,setDoc]=useState<DocumentoBI|null>(null),[error,setError]=useState('');
  const ticket=useRef(0);
  const close=(o:boolean)=>{if(!o){ticket.current++;setDoc(null);setError('');setLoading(false);}onOpenChange(o);};
  const preparar=async()=>{
    const id=++ticket.current;setLoading(true);setError('');
    try{
      const {data,error:err}=await supabase.functions.invoke('exportar-plantao-bi',{body:{empresaId:escopo.empresaId,de:escopo.de,ate:escopo.ate,versao}});
      if(err||data?.error)throw new Error(data?.error??'Não foi possível preparar o relatório.');
      if(id===ticket.current)setDoc(data as DocumentoBI);
    }catch(e){if(id===ticket.current)setError(e instanceof Error?e.message:'Não foi possível preparar o BI.');}
    finally{if(id===ticket.current)setLoading(false);}
  };
  const baixar=async()=>{
    if(!doc)return;const id=++ticket.current;setLoading(true);
    try{const bytes=await gerarExcelBI(doc);if(id!==ticket.current)return;const url=URL.createObjectURL(new Blob([new Uint8Array(bytes).buffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));const a=document.createElement('a');a.href=url;a.download=nomeArquivoBI(doc.escopo,doc.versao);a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast.success('BI exportado.');}
    catch{setError('Não foi possível gerar o arquivo. Tente novamente.');}finally{if(id===ticket.current)setLoading(false);}
  };
  const value=(v:unknown)=>typeof v==='object'&&v!==null&&'result'in v?String(v.result):String(v??'—');
  return <Dialog open={open} onOpenChange={close}><DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle className="flex items-center gap-2"><FileSpreadsheet className="h-5 w-5 text-primary"/>BI {versao==='completo'?'Completo':'Gerencial'}</DialogTitle><DialogDescription>{escopo.empresa} · {escopo.de.split('-').reverse().join('/')} a {escopo.ate.split('-').reverse().join('/')}</DialogDescription></DialogHeader>
    <div className="flex items-start gap-2 border-l-2 border-primary bg-primary/5 p-3 text-sm"><ShieldCheck className="h-4 w-4 shrink-0 text-primary"/><span>{versao==='completo'?'Uso interno e restrito: contém nomes, CPFs e observações individuais.':'Somente informações agregadas. Resultados de grupos pequenos podem aparecer como Protegido.'}</span></div>
    {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
    {doc&&<><div className="grid grid-cols-2 gap-3"><div><p className="text-xs text-muted-foreground">Atendimentos no período</p><p className="text-2xl font-semibold">{value(doc.tabelas[0]?.linhas[0]?.[1])}</p></div><div><p className="text-xs text-muted-foreground">Comparação anterior</p><p className="text-sm font-medium">{doc.anterior.de.split('-').reverse().join('/')} a {doc.anterior.ate.split('-').reverse().join('/')}</p></div></div>
      {versao==='completo'&&doc.qualidade.revisao>0&&<div className="flex gap-2 text-sm text-muted-foreground"><AlertTriangle className="h-4 w-4 shrink-0"/>{doc.qualidade.revisao} registro(s) com campos incompletos ou classificação ainda não validada.</div>}
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-muted-foreground">{doc.tabelas.map(t=><li key={t.nome}>{t.nome}</li>)}</ul>
    </>}
    <DialogFooter><Button variant="outline" onClick={()=>close(false)}>Fechar</Button><Button onClick={doc?baixar:preparar} disabled={loading}>{loading?<Loader2 className="mr-2 h-4 w-4 animate-spin"/>:<Download className="mr-2 h-4 w-4"/>}{doc?'Baixar Excel':'Preparar BI'}</Button></DialogFooter>
  </DialogContent></Dialog>;
}
