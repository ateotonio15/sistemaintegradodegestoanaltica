import { useEffect, useState } from 'react';
import { X, CalendarDays, MapPin, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { chaveSessaoConvite, conviteFechadoNaSessao, fecharConviteNaSessao } from '@/lib/convite-confraternizacao';
import arte from '@/assets/convite-confraternizacao-2026.jpeg.asset.json';
export function ConviteConfraternizacao(){
 const {user,isCorretora,isAdminEmpresa}=useAuth();
 const key=user?chaveSessaoConvite(user.id,user.last_sign_in_at):'';
 const [closed,setClosed]=useState(()=>key?conviteFechadoNaSessao(sessionStorage,key):false);
 const [expanded,setExpanded]=useState(false);
 useEffect(()=>{setClosed(key?conviteFechadoNaSessao(sessionStorage,key):false);setExpanded(false);},[key]);
 if(!user||isCorretora||isAdminEmpresa||closed)return null;
 const close=()=>{fecharConviteNaSessao(sessionStorage,key);setClosed(true);};
 return <aside aria-label="Convite de confraternização" className={`siga-convite ${expanded?'siga-convite-expanded':''}`}>
  <div className="siga-convite-toolbar"><span>Você faz parte dessa festa</span><div className="flex items-center gap-1"><Button variant="ghost" size="icon" className="siga-convite-control siga-convite-expand" aria-label={expanded?'Recolher convite':'Ampliar convite'} title={expanded?'Recolher convite':'Ampliar convite'} onClick={()=>setExpanded(v=>!v)}>{expanded?<ChevronDown className="h-4 w-4"/>:<ChevronUp className="h-4 w-4"/>}</Button><Button variant="ghost" size="icon" className="siga-convite-control" aria-label="Fechar convite nesta sessão" title="Fechar nesta sessão" onClick={close}><X className="h-4 w-4"/></Button></div></div>
  <div className="siga-convite-content"><img src={arte.url} className="siga-convite-image" alt="Convite oficial: Confraternização de Final de Ano — Cadastro, Pós-Vendas e Sinistralidade. Tema Estou no Lugar Errado. 07/12/2026 às 19h30, Cantare Karaokê. É hora de celebrar as conquistas, fortalecer nossos laços e encerrar mais um ciclo juntos!"/>
  <div className="siga-convite-details"><h2>Confraternização de Final de Ano</h2><p>Cadastro, Pós-Vendas e Sinistralidade</p><div className="siga-convite-info"><CalendarDays className="h-4 w-4 shrink-0"/><span>07/12/2026 · 19h30</span></div><div className="siga-convite-info"><MapPin className="h-4 w-4 shrink-0"/><span>Cantare Karaokê</span></div></div></div>
 </aside>;
}
