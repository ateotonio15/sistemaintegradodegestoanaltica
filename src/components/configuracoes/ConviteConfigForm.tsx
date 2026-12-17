import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ImagePlus, Loader2, Save, Eye, Megaphone, CalendarDays } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useConviteConfig, imagemConvite } from '@/hooks/useConviteConfig';
import { conviteSchema, PERFIS_CONVITE, type ConviteConfig } from '@/lib/convite-config';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ElfoConvite } from '@/components/natal/ElfoConvite';
import { ConviteDetalhes } from '@/components/natal/ConviteDetalhes';
export function ConviteConfigForm() {
 const { role } = useAuth();
 const consulta = useConviteConfig();
 const cache = useQueryClient();
 const [draft, setDraft] = useState<ConviteConfig | null>(null);
 const [busy, setBusy] = useState(false);
 const [preview, setPreview] = useState(false);
 const [imagem, setImagem] = useState<string | null>(null);
 const [avatarImagem, setAvatarImagem] = useState<string | null>(null);
 const conviteInput = useRef<HTMLInputElement>(null);
 const avatarInput = useRef<HTMLInputElement>(null);
 useEffect(() => { if (!draft && consulta.data) { setDraft(consulta.data.config); setImagem(consulta.data.imagem); setAvatarImagem(consulta.data.avatarImagem); } }, [consulta.data, draft]);
 if (role !== 'admin') return null;
 if (!draft) return <section className="border-t pt-5"><h2 className="font-semibold">Convites do sistema</h2><p className="text-sm text-muted-foreground">{consulta.isError ? 'Não foi possível carregar o convite.' : 'Carregando convite…'}</p>{consulta.isError && <Button variant="outline" onClick={() => consulta.refetch()}>Tentar novamente</Button>}</section>;
 const alterar = (valores: Partial<ConviteConfig>) => setDraft({ ...draft, ...valores });
 const upload = async (file: File | undefined, tipo: 'convite' | 'avatar') => {
 if (!file) return;
 if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) { toast.error('Escolha uma imagem PNG, JPG ou WebP de até 5 MB.'); return; }
 setBusy(true);
 try {
 const extensao = file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1];
 const path = `${tipo}/${crypto.randomUUID()}.${extensao}`;
 const { error } = await supabase.storage.from('convites').upload(path, file, { contentType: file.type });
 if (error) throw error;
 const url = await imagemConvite(path);
 if (tipo === 'convite') { alterar({ imagem_path: path }); setImagem(url); } else { alterar({ avatar_path: path, avatar: 'imagem' }); setAvatarImagem(url); }
 } catch { toast.error('Não foi possível carregar a imagem. Tente novamente.'); } finally { setBusy(false); }
 };
 const salvar = async () => {
 const parsed = conviteSchema.safeParse(draft);
 if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? 'Confira os campos do convite.'); return; }
 setBusy(true);
 try {
 const { data, error } = await supabase.from('config_convite').update({ ...parsed.data, atualizado_em: new Date().toISOString() }).eq('id', true).select('id').single();
 if (error || !data) throw error;
 await cache.invalidateQueries({ queryKey: ['config-convite'] });
 toast.success('Convite salvo.');
 } catch { toast.error('Não foi possível salvar o convite.'); } finally { setBusy(false); }
 };
 return <section className="space-y-5 border-t pt-5" aria-label="Convites do sistema">
 <div className="flex items-center justify-between gap-3"><h2 className="flex items-center gap-2 font-semibold"><Megaphone className="h-5 w-5 text-primary"/>Convites do sistema</h2><div className="flex items-center gap-2"><Switch id="convite-ativo" checked={draft.ativo} onCheckedChange={ativo => alterar({ ativo })}/><Label htmlFor="convite-ativo">Convite ativo</Label></div></div>
 <div className="grid gap-4 sm:grid-cols-2">
 <div className="space-y-2 sm:col-span-2"><Label htmlFor="convite-titulo">Título do convite</Label><Input id="convite-titulo" maxLength={160} value={draft.titulo} onChange={e => alterar({ titulo: e.target.value })}/></div>
 <div className="space-y-2"><Label htmlFor="convite-inicio">Exibir a partir de</Label><Input id="convite-inicio" type="date" value={draft.inicio} onChange={e => alterar({ inicio: e.target.value })}/></div>
 <div className="space-y-2"><Label htmlFor="convite-fim">Exibir até (inclusive)</Label><Input id="convite-fim" type="date" min={draft.inicio} value={draft.fim} onChange={e => alterar({ fim: e.target.value })}/></div>
 <div className="space-y-2 sm:col-span-2"><Label htmlFor="convite-mensagem">Texto do convite</Label><Textarea id="convite-mensagem" maxLength={500} rows={4} value={draft.mensagem} onChange={e => alterar({ mensagem: e.target.value })}/><p className="text-xs text-muted-foreground">Esse texto aparece no convite e no balão do avatar. A imagem não é alterada.</p></div>
 <div className="space-y-2"><Label htmlFor="convite-dia">Dia do evento</Label><Popover><PopoverTrigger asChild><Button type="button" id="convite-dia" variant="outline" className="w-full justify-start font-normal"><CalendarDays className="mr-2 h-4 w-4"/>{draft.dia_evento ? format(new Date(`${draft.dia_evento}T12:00:00`), 'dd/MM/yyyy') : 'Selecionar dia'}</Button></PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" locale={ptBR} selected={draft.dia_evento ? new Date(`${draft.dia_evento}T12:00:00`) : undefined} defaultMonth={draft.dia_evento ? new Date(`${draft.dia_evento}T12:00:00`) : undefined} onSelect={dia => alterar({ dia_evento: dia ? format(dia, 'yyyy-MM-dd') : null })} initialFocus className="pointer-events-auto"/></PopoverContent></Popover><p className="text-xs text-muted-foreground">Independente do período de exibição acima.</p>{draft.dia_evento && <Button type="button" variant="ghost" size="sm" onClick={() => alterar({ dia_evento: null })}>Limpar dia</Button>}</div>
 <div className="space-y-2"><Label htmlFor="convite-local">Local do evento</Label><Input id="convite-local" maxLength={300} value={draft.local_evento ?? ''} onChange={e => alterar({ local_evento: e.target.value })}/></div>
 </div>
 <fieldset className="space-y-3"><legend className="text-sm font-medium">Perfis que devem ver</legend><div className="grid gap-3 sm:grid-cols-3">{Object.entries(PERFIS_CONVITE).map(([key, label]) => <div key={key} className="flex items-center gap-2"><Checkbox id={`convite-perfil-${key}`} checked={draft.perfis.some(p => p === key)} onCheckedChange={checked => alterar({ perfis: checked ? [...draft.perfis, key as keyof typeof PERFIS_CONVITE] : draft.perfis.filter(p => p !== key) })}/><Label htmlFor={`convite-perfil-${key}`} className="text-sm">{label}</Label></div>)}</div></fieldset>
 <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-3"><Label>Imagem do convite</Label>{imagem && <img src={imagem} alt="Imagem do convite" className="h-40 w-full rounded-md bg-muted object-contain"/>}<input ref={conviteInput} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { void upload(e.target.files?.[0], 'convite'); e.target.value = ''; }}/><Button variant="outline" disabled={busy} onClick={() => conviteInput.current?.click()}><ImagePlus className="mr-2 h-4 w-4"/>Trocar imagem do convite</Button></div>
 <div className="space-y-3"><Label htmlFor="convite-avatar">Avatar</Label><Select value={draft.avatar} onValueChange={avatar => alterar({ avatar: avatar as ConviteConfig['avatar'] })}><SelectTrigger id="convite-avatar"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="elfo">Elfo com trenó</SelectItem><SelectItem value="megafone">Megafone</SelectItem><SelectItem value="imagem">Imagem personalizada</SelectItem></SelectContent></Select>
 <div className="flex h-32 items-center justify-center rounded-md bg-muted">{draft.avatar === 'elfo' ? <div className="w-40"><ElfoConvite onOpen={() => setPreview(true)}/></div> : draft.avatar === 'imagem' && avatarImagem ? <img src={avatarImagem} alt="Avatar do convite" className="h-28 w-28 object-contain"/> : <Megaphone className="h-14 w-14 text-primary"/>}</div>
 {draft.avatar === 'imagem' && <><input ref={avatarInput} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { void upload(e.target.files?.[0], 'avatar'); e.target.value = ''; }}/><Button variant="outline" disabled={busy} onClick={() => avatarInput.current?.click()}><ImagePlus className="mr-2 h-4 w-4"/>Escolher imagem do avatar</Button></>}</div></div>
 <div className="flex flex-wrap justify-end gap-2"><Button variant="outline" onClick={() => setPreview(true)}><Eye className="mr-2 h-4 w-4"/>Visualizar convite</Button><Button disabled={busy} onClick={salvar}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Save className="mr-2 h-4 w-4"/>}Salvar convite</Button></div>
 <Dialog open={preview} onOpenChange={setPreview}><DialogContent className="max-h-[85dvh] overflow-y-auto"><DialogTitle className="break-words">{draft.titulo}</DialogTitle><DialogDescription className="sr-only">Informações do convite</DialogDescription>{imagem && <img src={imagem} alt={draft.titulo} className="max-h-[60dvh] w-full object-contain"/>}<ConviteDetalhes config={draft}/></DialogContent></Dialog>
 </section>;
}
