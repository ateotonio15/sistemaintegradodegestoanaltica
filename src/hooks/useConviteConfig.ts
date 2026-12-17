import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { conviteSchema } from '@/lib/convite-config';
import arte from '@/assets/convite-confraternizacao-2026.jpeg.asset.json';
export async function imagemConvite(path: string | null) {
 if (!path) return null;
 const { data, error } = await supabase.storage.from('convites').createSignedUrl(path, 3600);
 if (error) throw error;
 return data.signedUrl;
}
export function useConviteConfig() {
 const { user, role } = useAuth();
 return useQuery({ queryKey: ['config-convite', user?.id, role], enabled: !!user, staleTime: 30_000, refetchInterval: 60_000,
 queryFn: async () => {
 const { data, error } = await supabase.from('config_convite').select('*').eq('id', true).maybeSingle();
 if (error) throw error;
 if (!data) return null;
 const config = conviteSchema.parse(data);
 const [imagem, avatarImagem] = await Promise.all([imagemConvite(config.imagem_path), imagemConvite(config.avatar_path)]);
 return { config, imagem: imagem ?? (config.titulo === 'Confraternização de Final de Ano' ? arte.url : null), avatarImagem };
 }});
}
