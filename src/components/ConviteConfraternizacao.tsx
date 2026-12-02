import { useEffect, useState } from 'react';
import { CalendarDays, MapPin, RotateCcw } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ElfoConvite } from '@/components/natal/ElfoConvite';
import { useAuth } from '@/hooks/useAuth';
import { chaveSessaoConvite, perfilVeConvite, tempoAteEntradaConvite } from '@/lib/convite-confraternizacao';
import arte from '@/assets/convite-confraternizacao-2026.jpeg.asset.json';
const FRASES_ELFO = [
 'Já conferiu o convite? O presente está no saco!',
 'Você vai, né? A equipe espera por você!',
 'Tem uma surpresa de fim de ano esperando por você!',
 'Cadastro, Pós-Vendas e Sinistralidade: vamos celebrar juntos!',
 'Já escolheu seu look de “Estou no Lugar Errado”?',
 'Dia 7 tem encontro marcado no Cantare Karaokê!',
];
export function ConviteConfraternizacao({menuLateral='nenhum'}:{menuLateral?:'aberto'|'recolhido'|'nenhum'}){
 const {user,role,isCorretora,isAdminEmpresa}=useAuth();
 const key=user?chaveSessaoConvite(user.id,user.last_sign_in_at):'';
 const permitido=perfilVeConvite(role);
 const {pathname}=useLocation();
 const [anchor,setAnchor]=useState<HTMLElement|null>(null);
 const [fase,setFase]=useState<'visivel'|'saindo'|'oculto'>('visivel');
 const [expanded,setExpanded]=useState(false);
 const [entrada,setEntrada]=useState(0);
 const [frase,setFrase]=useState(0);
 useEffect(()=>{setAnchor(document.getElementById('convite-elfo-linha'));},[pathname]);
 useEffect(()=>{
  if(fase!=='visivel')return;
  const timer=setInterval(()=>setFrase(valor=>(valor+1)%FRASES_ELFO.length),12_000);
  return ()=>clearInterval(timer);
 },[fase]);
 useEffect(()=>{
  setExpanded(false);
  try {setFase(sessionStorage.getItem(`${key}:recolhido`)==='sim'?'oculto':'visivel');}catch {setFase('visivel');}
 },[key]);
 useEffect(()=>{
  if(fase!=='saindo')return;
  const timer=setTimeout(()=>setFase('oculto'),window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:4100);
  return ()=>clearTimeout(timer);
 },[fase]);
 useEffect(()=>{
  if(!key||isCorretora||isAdminEmpresa||!permitido)return;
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
    setFase('visivel');
    try {sessionStorage.removeItem(`${key}:recolhido`);}catch { /* Mantém a apresentação local. */ }
   }
   timer=setTimeout(verificar,tempoAteEntradaConvite(ultimaEntrada,agora)||60_000);
  };
  verificar();
  document.addEventListener('visibilitychange',verificar);
  return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',verificar);};
 },[key,isCorretora,isAdminEmpresa,permitido]);
 if(!user||isCorretora||isAdminEmpresa||!permitido)return null;
 const abrir=()=>{
  setExpanded(true);
  setFase('saindo');
  try {sessionStorage.setItem(`${key}:recolhido`,'sim');}catch { /* Mantém o recolhimento local. */ }
 };
 const cena=fase==='oculto'?null:<aside key={`${entrada}:${fase}`} aria-label="Convite de confraternização" data-menu-lateral={menuLateral} className={`siga-convite-elfo${anchor?' convite-elfo-na-linha':' convite-elfo-compacto'}${fase==='saindo'?' convite-elfo-saindo':entrada>0?' convite-elfo-entrando':''}`} onAnimationEnd={event=>{if(event.target===event.currentTarget&&fase==='saindo')setFase('oculto');}}>
   <p className="convite-elfo-balao">{FRASES_ELFO[frase]}</p>
   <Button variant="ghost" size="icon" className="convite-elfo-fechar convite-elfo-testar" aria-label="Testar entrada do elfo" title="Testar entrada do elfo" onClick={()=>setEntrada(valor=>valor+1)}><RotateCcw className="h-3.5 w-3.5"/></Button>
   <ElfoConvite onOpen={abrir}/>
  </aside>;
 return <>
  {anchor?createPortal(cena,anchor):cena}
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
