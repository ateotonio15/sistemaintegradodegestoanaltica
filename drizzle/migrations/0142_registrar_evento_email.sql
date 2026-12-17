CREATE FUNCTION public.registrar_evento_email(p_token uuid, p_tipo text, p_agente text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_link text; v_ag text;
BEGIN
 IF p_tipo NOT IN ('abertura','clique') THEN RAISE EXCEPTION 'Tipo invalido'; END IF;
 v_ag := left(btrim(coalesce(p_agente,'')), 300);
 IF NOT EXISTS (SELECT 1 FROM public.email_rastreamentos WHERE id = p_token) THEN RAISE EXCEPTION 'Rastreio nao encontrado'; END IF;
 SELECT link INTO v_link FROM public.email_rastreamentos WHERE id = p_token FOR UPDATE;
 UPDATE public.email_rastreamentos
   SET aberto_em = coalesce(aberto_em, now()),
       aberto_vezes = aberto_vezes + (CASE WHEN p_tipo = 'abertura' THEN 1 ELSE 0 END),
       cliques = cliques + (CASE WHEN p_tipo = 'clique' THEN 1 ELSE 0 END),
       ultimo_evento_em = now(),
       primeiro_user_agent = coalesce(primeiro_user_agent, nullif(v_ag,'')),
       ultimo_user_agent = coalesce(nullif(v_ag,''), ultimo_user_agent),
       suspeito = suspeito OR (lower(v_ag) LIKE '%bot%' OR lower(v_ag) LIKE '%crawl%' OR lower(v_ag) LIKE '%scanner%' OR lower(v_ag) LIKE '%safelinks%' OR lower(v_ag) LIKE '%proofpoint%' OR lower(v_ag) LIKE '%barracuda%' OR lower(v_ag) LIKE '%mimecast%' OR lower(v_ag) LIKE '%curl%' OR lower(v_ag) LIKE '%python%' OR lower(v_ag) LIKE '%wget%' OR lower(v_ag) LIKE '%headless%')
 WHERE id = p_token;
 RETURN v_link;
END;
$$;
REVOKE ALL ON FUNCTION public.registrar_evento_email(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.registrar_evento_email(uuid, text, text) TO service_role;
COMMENT ON FUNCTION public.registrar_evento_email(uuid, text, text) IS 'Anota abertura ou clique de e-mail enviado pelo SIGA; execucao exclusiva do servico interno. Abertura nao prova leitura.';