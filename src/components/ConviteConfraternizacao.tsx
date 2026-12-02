import { useEffect, useState } from 'react';
import { X, CalendarDays, MapPin, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ElfoConvite } from '@/components/natal/ElfoConvite';
import { useAuth } from '@/hooks/useAuth';
import { chaveSessaoConvite, conviteFechadoNaSessao, fecharConviteNaSessao, tempoAteEntradaConvite } from '@/lib/convite-confraternizacao';
import arte from '@/assets/convite-confraternizacao-2026.jpeg.asset.json';
export function ConviteConfraternizacao(){
 const {user,isCorretora,isAdminEmpresa}=useAuth();
 const key=user?chaveSessaoConvite(user.id,user.last_sign_in_at):'';
 const [closed,setClosed]=useState(()=>key?conviteFechadoNaSessao(sessionStorage,key):false);
 const [expanded,setExpanded]=useState(false);
 const [entrada,setEntrada]=useState(0);
 useEffect(()=>{setClosed(key?conviteFechadoNaSessao(sessionStorage,key):false);setExpanded(false);},[key]);
 useEffect(()=>{
  if(!key||isCorretora||isAdminEmpresa||closed)return;
  const storageKey=`${key}:ultima-entrada`;
  let ultimaEntrada: number | null = null;
  try {
   const salvo=sessionStorage.getItem(storageKey);
   const valor=salvo===null?NaN:Number(salvo);
   if(Number.isFinite(valor))ultimaEntrada=valor;
  } catch { /* O temporizador funciona mesmo sem armazenamento. */ }
  let timer: ReturnType<typeof setTimeout>;
  const verificar=()=>{
   clearTimeout(timer);
   const agora=Date.now();
   const restante=tempoAteEntradaConvite(ultimaEntrada,agora);
   if(restante===0&&!document.hidden){
    ultimaEntrada=agora;
    try {sessionStorage.setItem(storageKey,String(agora));}catch { /* Mantém o intervalo local. */ }
    setEntrada(valor=>valor+1);
   }
   timer=setTimeout(verificar,tempoAteEntradaConvite(ultimaEntrada,agora)||60_000);
  };
  verificar();
  document.addEventListener('visibilitychange',verificar);
  return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',verificar);};
 },[key,isCorretora,isAdminEmpresa,closed]);
 if(!user||isCorretora||isAdminEmpresa||closed)return null;
 const close=()=>{fecharConviteNaSessao(sessionStorage,key);setClosed(true);};
 return <>
  <aside key={entrada} aria-label="Convite de confraternização" className={`siga-convite-elfo${entrada>0?' convite-elfo-entrando':''}`}>
   <Button variant="ghost" size="icon" className="convite-elfo-fechar convite-elfo-testar" aria-label="Testar entrada do elfo" title="Testar entrada do elfo" onClick={()=>setEntrada(valor=>valor+1)}><RotateCcw className="h-3.5 w-3.5"/></Button>
   <Button variant="ghost" size="icon" className="convite-elfo-fechar" aria-label="Fechar convite nesta sessão" title="Fechar nesta sessão" onClick={close}><X className="h-3.5 w-3.5"/></Button>
   <ElfoConvite onOpen={()=>setExpanded(true)}/>
  </aside>
  <Dialog open={expanded} onOpenChange={setExpanded}>
   <DialogContent className="siga-convite-modal">
    <DialogTitle className="sr-only">Confraternização de Final de Ano</DialogTitle>
    <DialogDescription className="sr-only">Cadastro, Pós-Vendas e Sinistralidade — 07/12/2026 às 19h30, Cantare Karaokê.</DialogDescription>
    <img src={arte.url} className="siga-convite-image" alt="Convite oficial: Confraternização de Final de Ano — Cadastro, Pós-Vendas e Sinistralidade. Tema Estou no Lugar Errado. 07/12/2026 às 19h30, Cantare Karaokê. É hora de celebrar as conquistas, fortalecer nossos laços e encerrar mais um ciclo juntos!"/>
    <div className="siga-convite-details"><h2>Confraternização de Final de Ano</h2><p>Cadastro, Pós-Vendas e Sinistralidade</p><div className="siga-convite-info"><CalendarDays className="h-4 w-4 shrink-0"/><span>07/12/2026 · 19h30</span></div><div className="siga-convite-info"><MapPin className="h-4 w-4 shrink-0"/><span>Cantare Karaokê</span></div></div>
   </DialogContent>
  </Dialog>
 </>;
}
