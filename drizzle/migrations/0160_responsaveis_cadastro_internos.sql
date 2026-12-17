CREATE OR REPLACE FUNCTION public.listar_responsaveis_cadastro()
RETURNS TABLE(user_id uuid, display_name text, username text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
 SELECT p.user_id, p.display_name, p.username
 FROM public.profiles p
 WHERE auth.uid() IS NOT NULL
 AND EXISTS (SELECT 1 FROM public.user_roles caller WHERE caller.user_id=auth.uid() AND caller.role IN ('admin','admin_interno','comum','administradoras','executivo','executivo_externo','financeiro','diretora','enfermeira'))
 AND NOT EXISTS (SELECT 1 FROM public.empresa_usuarios e WHERE e.user_id=auth.uid() AND e.papel='admin_empresa')
 AND NOT EXISTS (SELECT 1 FROM public.corretora_usuarios c WHERE c.user_id=auth.uid())
 AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id=p.user_id AND r.role='comum')
 AND NOT EXISTS (SELECT 1 FROM public.empresa_usuarios e WHERE e.user_id=p.user_id AND e.papel='admin_empresa')
 AND NOT EXISTS (SELECT 1 FROM public.corretora_usuarios c WHERE c.user_id=p.user_id)
 ORDER BY COALESCE(p.display_name,p.username),p.user_id;
$$;
REVOKE ALL ON FUNCTION public.listar_responsaveis_cadastro() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.listar_responsaveis_cadastro() TO authenticated;
