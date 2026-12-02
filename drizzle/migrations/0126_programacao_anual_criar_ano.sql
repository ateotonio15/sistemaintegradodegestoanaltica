CREATE OR REPLACE FUNCTION public.criar_programacao_anual(p_ano integer, p_copiar_de integer DEFAULT NULL)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_nome text;
  v_perfis text;
  v_secao text;
  v_mes integer;
  v_origem public.palestras_programacao_anual%rowtype;
  v_novo public.palestras_programacao_anual%rowtype;
BEGIN
  IF (select auth.uid()) IS NULL OR NOT (select public.has_role((select auth.uid()), 'enfermeira')) THEN
    RAISE EXCEPTION 'Somente o perfil Enfermeira pode editar a Programação Anual.' USING ERRCODE = '42501';
  END IF;
  IF p_ano IS NULL OR p_ano NOT BETWEEN 2000 AND 2200 THEN
    RAISE EXCEPTION 'Ano inválido para a Programação Anual.';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('programacao_anual_criar'), p_ano);
  IF EXISTS (SELECT 1 FROM public.palestras_programacao_anual WHERE ano = p_ano) THEN
    RAISE EXCEPTION 'ANO_EXISTENTE: já existe uma Programação Anual para %.', p_ano;
  END IF;
  IF p_copiar_de IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.palestras_programacao_anual WHERE ano = p_copiar_de) THEN
    RAISE EXCEPTION 'Não há programação em % para aproveitar.', p_copiar_de;
  END IF;

  SELECT COALESCE(NULLIF(btrim(p.display_name), ''), NULLIF(btrim(p.username), ''))
    INTO v_nome FROM public.profiles p WHERE p.user_id = (select auth.uid()) LIMIT 1;
  v_nome := COALESCE(v_nome, 'Usuário não identificado');
  SELECT string_agg(ur.role::text, ', ' ORDER BY ur.role::text)
    INTO v_perfis FROM public.user_roles ur WHERE ur.user_id = (select auth.uid());

  FOREACH v_secao IN ARRAY ARRAY['gestantes', 'campanhas'] LOOP
    FOR v_mes IN 1..12 LOOP
      v_origem := NULL;
      IF p_copiar_de IS NOT NULL THEN
        SELECT * INTO v_origem FROM public.palestras_programacao_anual
          WHERE ano = p_copiar_de AND secao = v_secao AND mes = v_mes;
      END IF;
      INSERT INTO public.palestras_programacao_anual
        (ano, secao, mes, titulo, tema, descricao, cor_nome, cor_hex, atualizado_por, atualizado_por_nome)
      VALUES (p_ano, v_secao, v_mes,
        COALESCE(v_origem.titulo, ''), COALESCE(v_origem.tema, ''), COALESCE(v_origem.descricao, ''),
        COALESCE(v_origem.cor_nome, ''), COALESCE(v_origem.cor_hex, '#16a34a'),
        (select auth.uid()), v_nome)
      RETURNING * INTO v_novo;
      INSERT INTO public.palestras_programacao_historico
        (programacao_id, ano, secao, mes, antes, depois, usuario_id, usuario_nome, usuario_perfil)
      VALUES (v_novo.id, p_ano, v_secao, v_mes, '{}'::jsonb,
        jsonb_build_object('titulo', v_novo.titulo, 'tema', v_novo.tema, 'descricao', v_novo.descricao,
          'cor_nome', v_novo.cor_nome, 'cor_hex', v_novo.cor_hex),
        (select auth.uid()), v_nome, COALESCE(v_perfis, 'enfermeira'));
    END LOOP;
  END LOOP;
  RETURN 24;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.criar_programacao_anual(integer, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.criar_programacao_anual(integer, integer) TO authenticated, service_role;