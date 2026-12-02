CREATE OR REPLACE FUNCTION public.salvar_programacao_anual(p_ano integer, p_itens jsonb)
RETURNS SETOF public.palestras_programacao_anual
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_item jsonb;
  v_antes public.palestras_programacao_anual%rowtype;
  v_depois public.palestras_programacao_anual%rowtype;
  v_id uuid;
  v_versao integer;
  v_titulo text;
  v_tema text;
  v_descricao text;
  v_cor_nome text;
  v_cor_hex text;
  v_nome text;
  v_perfis text;
BEGIN
  IF (select auth.uid()) IS NULL OR NOT (select public.has_role((select auth.uid()), 'enfermeira')) THEN
    RAISE EXCEPTION 'Somente o perfil Enfermeira pode editar a Programação Anual.' USING ERRCODE = '42501';
  END IF;

  IF p_ano NOT BETWEEN 2000 AND 2200 OR p_itens IS NULL OR jsonb_typeof(p_itens) <> 'array'
    OR jsonb_array_length(p_itens) > 24 THEN
    RAISE EXCEPTION 'Dados da Programação Anual inválidos.';
  END IF;

  SELECT COALESCE(NULLIF(btrim(p.display_name), ''), NULLIF(btrim(p.username), ''))
    INTO v_nome
    FROM public.profiles p WHERE p.user_id = (select auth.uid()) LIMIT 1;
  v_nome := COALESCE(v_nome, 'Usuário não identificado');
  SELECT string_agg(ur.role::text, ', ' ORDER BY ur.role::text)
    INTO v_perfis FROM public.user_roles ur WHERE ur.user_id = (select auth.uid());

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_itens)
  LOOP
    IF jsonb_typeof(v_item) <> 'object' THEN
      RAISE EXCEPTION 'Dados da Programação Anual inválidos.';
    END IF;
    v_id := (v_item ->> 'id')::uuid;
    v_versao := (v_item ->> 'versao')::integer;
    v_titulo := btrim(COALESCE(v_item ->> 'titulo', ''));
    v_tema := btrim(COALESCE(v_item ->> 'tema', ''));
    v_descricao := btrim(COALESCE(v_item ->> 'descricao', ''));
    v_cor_nome := btrim(COALESCE(v_item ->> 'cor_nome', ''));
    v_cor_hex := lower(btrim(COALESCE(v_item ->> 'cor_hex', '')));

    IF v_id IS NULL OR v_versao IS NULL OR v_versao <= 0 THEN
      RAISE EXCEPTION 'A versão do cartão é obrigatória para salvar a Programação Anual.';
    END IF;
    IF char_length(v_titulo) > 180 OR char_length(v_tema) > 300
      OR char_length(v_descricao) > 5000 OR char_length(v_cor_nome) > 80
      OR v_cor_hex !~ '^#[0-9a-f]{6}$' THEN
      RAISE EXCEPTION 'Revise os textos e a cor informada para a Programação Anual.';
    END IF;

    SELECT * INTO v_antes
      FROM public.palestras_programacao_anual
      WHERE id = v_id AND ano = p_ano
      FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'O mês informado não pertence à programação de %.', p_ano;
    END IF;
    IF v_antes.versao <> v_versao THEN
      RAISE EXCEPTION 'CONFLITO_VERSAO: esta programação foi alterada por outra pessoa. Recarregue antes de salvar.';
    END IF;

    IF v_antes.titulo = v_titulo AND v_antes.tema = v_tema
      AND v_antes.descricao = v_descricao AND v_antes.cor_nome = v_cor_nome
      AND v_antes.cor_hex = v_cor_hex THEN
      RETURN NEXT v_antes;
      CONTINUE;
    END IF;

    UPDATE public.palestras_programacao_anual
      SET titulo = v_titulo,
          tema = v_tema,
          descricao = v_descricao,
          cor_nome = v_cor_nome,
          cor_hex = v_cor_hex,
          versao = versao + 1,
          atualizado_por = (select auth.uid()),
          atualizado_por_nome = v_nome,
          updated_at = now()
      WHERE id = v_id
      RETURNING * INTO v_depois;

    INSERT INTO public.palestras_programacao_historico (
      programacao_id, ano, secao, mes, antes, depois,
      usuario_id, usuario_nome, usuario_perfil
    ) VALUES (
      v_antes.id, v_antes.ano, v_antes.secao, v_antes.mes,
      jsonb_build_object('titulo', v_antes.titulo, 'tema', v_antes.tema,
        'descricao', v_antes.descricao, 'cor_nome', v_antes.cor_nome, 'cor_hex', v_antes.cor_hex),
      jsonb_build_object('titulo', v_depois.titulo, 'tema', v_depois.tema,
        'descricao', v_depois.descricao, 'cor_nome', v_depois.cor_nome, 'cor_hex', v_depois.cor_hex),
      (select auth.uid()), v_nome, COALESCE(v_perfis, 'enfermeira')
    );

    RETURN NEXT v_depois;
  END LOOP;
  RETURN;
END;
$$;

REVOKE ALL ON FUNCTION public.salvar_programacao_anual(integer, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.salvar_programacao_anual(integer, jsonb) TO authenticated, service_role;