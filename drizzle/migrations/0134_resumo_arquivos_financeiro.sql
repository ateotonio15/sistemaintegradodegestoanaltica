CREATE OR REPLACE FUNCTION public.resumo_financeiro_arquivos()
RETURNS TABLE(empresa_id uuid, categoria text, total bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT a.empresa_id, a.categoria, count(*)::bigint
  FROM public.financeiro_arquivos a
  WHERE a.status = 'ativo'
  GROUP BY a.empresa_id, a.categoria
$$;
REVOKE EXECUTE ON FUNCTION public.resumo_financeiro_arquivos() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.resumo_financeiro_arquivos() TO authenticated, service_role;