import { useEffect, useState } from 'react';
import { Megaphone, RotateCcw } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ElfoConvite } from '@/components/natal/ElfoConvite';
import { useAuth } from '@/hooks/useAuth';
import { chaveSessaoConvite, tempoAteEntradaConvite } from '@/lib/convite-confraternizacao';
import { useConviteConfig } from '@/hooks/useConviteConfig';
import { conviteVisivel } from '@/lib/convite-config';
import { ConviteDetalhes } from '@/components/natal/ConviteDetalhes';
export function ConviteConfraternizacao({menuLateral='nenhum'}:{menuLateral?:'aberto'|'recolhido'|'nenhum'}){
 const {user,role,isCorretora,isAdminEmpresa}=useAuth();
 const {data: convite}=useConviteConfig();
 const config=convite?.config;
 const key=user?`${chaveSessaoConvite(user.id,user.last_sign_in_at)}:${config?.inicio}:${config?.fim}:${config?.titulo}`:'';
 const [agora,setAgora]=useState(()=>new Date());
 const permitido=conviteVisivel(config,role,agora);
 const {pathname}=useLocation();
 const [anchor,setAnchor]=useState<HTMLElement|null>(null);
 const [fase,setFase]=useState<'visivel'|'saindo'|'oculto'>('visivel');
 const [expanded,setExpanded]=useState(false);
 const [entrada,setEntrada]=useState(0);
 useEffect(()=>{setAnchor(document.getElementById('convite-elfo-linha'));},[pathname]);
 useEffect(()=>{
  const timer=setInterval(()=>setAgora(new Date()),30_000);
  return ()=>clearInterval(timer);
 },[]);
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
 if(!user||isCorretora||isAdminEmpresa||!permitido||!config)return null;
 const abrir=()=>{
  setExpanded(true);
  setFase('saindo');
  try {sessionStorage.setItem(`${key}:recolhido`,'sim');}catch { /* Mantém o recolhimento local. */ }
 };
 const cena=fase==='oculto'?null:<aside key={`${entrada}:${fase}`} aria-label="Convite de confraternização" data-menu-lateral={menuLateral} className={`siga-convite-elfo${anchor?' convite-elfo-na-linha':' convite-elfo-compacto'}${fase==='saindo'?' convite-elfo-saindo':entrada>0?' convite-elfo-entrando':''}`} onAnimationEnd={event=>{if(event.target===event.currentTarget&&fase==='saindo')setFase('oculto');}}>
   <p className="convite-elfo-balao break-words">{config.mensagem || config.titulo}</p>
   <Button variant="ghost" size="icon" className="convite-elfo-fechar convite-elfo-testar" aria-label="Repetir entrada do convite" title="Repetir entrada do convite" onClick={()=>setEntrada(valor=>valor+1)}><RotateCcw className="h-3.5 w-3.5"/></Button>
   {config.avatar==='elfo' ? <ElfoConvite onOpen={abrir} titulo={config.titulo}/> : <Button variant="ghost" className="h-24 w-full" onClick={abrir} aria-label={`Abrir convite da ${config.titulo}`}>
    {config.avatar==='imagem' && convite?.avatarImagem ? <img src={convite.avatarImagem} alt="" className="h-24 w-24 object-contain"/> : <Megaphone className="h-16 w-16 text-primary"/>}
   </Button>}
  </aside>;
 return <>
  {anchor?createPortal(cena,anchor):cena}
  <Dialog open={expanded} onOpenChange={setExpanded}>
   <DialogContent className="max-h-[90dvh] overflow-y-auto">
    <DialogTitle className="break-words">{config.titulo}</DialogTitle>
    <DialogDescription className="sr-only">Informações do convite</DialogDescription>
    {convite?.imagem && <img src={convite.imagem} className="max-h-[65dvh] w-full object-contain" alt={config.titulo}/>}
    <ConviteDetalhes config={config}/>
   </DialogContent>
  </Dialog>
 </>;
}
