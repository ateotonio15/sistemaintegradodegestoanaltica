CREATE TABLE public.palestras_programacao_anual (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ano integer NOT NULL,
  secao text NOT NULL CHECK (secao IN ('gestantes', 'campanhas')),
  mes integer NOT NULL CHECK (mes BETWEEN 1 AND 12),
  titulo text NOT NULL DEFAULT '',
  tema text NOT NULL DEFAULT '',
  descricao text NOT NULL DEFAULT '',
  cor_nome text NOT NULL DEFAULT '',
  cor_hex text NOT NULL DEFAULT '#16a34a' CHECK (cor_hex ~ '^#[0-9A-Fa-f]{6}$'),
  versao integer NOT NULL DEFAULT 1 CHECK (versao > 0),
  atualizado_por uuid,
  atualizado_por_nome text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (ano, secao, mes)
);

GRANT SELECT ON public.palestras_programacao_anual TO authenticated;
GRANT ALL ON public.palestras_programacao_anual TO service_role;
ALTER TABLE public.palestras_programacao_anual ENABLE ROW LEVEL SECURITY;
CREATE POLICY programacao_anual_read ON public.palestras_programacao_anual
  FOR SELECT TO authenticated USING ((select public.has_any_role((select auth.uid()))));
CREATE INDEX programacao_anual_ano_idx ON public.palestras_programacao_anual (ano, secao, mes);

CREATE TABLE public.palestras_programacao_historico (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  programacao_id uuid NOT NULL REFERENCES public.palestras_programacao_anual(id) ON DELETE RESTRICT,
  ano integer NOT NULL,
  secao text NOT NULL,
  mes integer NOT NULL,
  antes jsonb NOT NULL,
  depois jsonb NOT NULL,
  usuario_id uuid,
  usuario_nome text NOT NULL,
  usuario_perfil text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.palestras_programacao_historico TO authenticated;
GRANT ALL ON public.palestras_programacao_historico TO service_role;
ALTER TABLE public.palestras_programacao_historico ENABLE ROW LEVEL SECURITY;
CREATE POLICY programacao_historico_read ON public.palestras_programacao_historico
  FOR SELECT TO authenticated USING ((select public.has_any_role((select auth.uid()))));
CREATE INDEX programacao_historico_ano_idx ON public.palestras_programacao_historico (ano, created_at DESC);
CREATE INDEX programacao_historico_item_idx ON public.palestras_programacao_historico (programacao_id, created_at DESC);

INSERT INTO public.palestras_programacao_anual (ano, secao, mes, tema) VALUES
  (2026, 'gestantes', 1, 'Boas-vindas à gestação'),
  (2026, 'gestantes', 2, 'Hidratação e alimentação na gestação'),
  (2026, 'gestantes', 3, 'Importância do pré-natal'),
  (2026, 'gestantes', 4, 'Vacinação na gestação'),
  (2026, 'gestantes', 5, 'Rede de apoio à gestante'),
  (2026, 'gestantes', 6, 'Vínculo com o bebê antes do nascimento'),
  (2026, 'gestantes', 7, 'Primeiros cuidados com o bebê'),
  (2026, 'gestantes', 8, 'Amamentação'),
  (2026, 'gestantes', 9, 'Saúde mental na gestação'),
  (2026, 'gestantes', 10, 'Preparo do corpo para o parto'),
  (2026, 'gestantes', 11, 'Pós-parto e autocuidado'),
  (2026, 'gestantes', 12, 'Primeiros socorros com o recém-nascido');

INSERT INTO public.palestras_programacao_anual (ano, secao, mes, tema, cor_nome, cor_hex) VALUES
  (2026, 'campanhas', 1, 'Saúde Mental', 'Branco', '#f8fafc'),
  (2026, 'campanhas', 2, 'Conscientização sobre a Fibromialgia', 'Roxo', '#7c3aed'),
  (2026, 'campanhas', 3, 'Endometriose e Câncer de Colo do Útero', 'Lilás / Amarelo', '#c084fc'),
  (2026, 'campanhas', 4, 'Dia Mundial da Saúde', 'Verde', '#16a34a'),
  (2026, 'campanhas', 5, 'Doenças Dermatológicas', 'Roxo', '#7c3aed'),
  (2026, 'campanhas', 6, 'Doação de Sangue', 'Vermelho', '#dc2626'),
  (2026, 'campanhas', 7, 'Hepatites Virais', 'Amarelo', '#eab308'),
  (2026, 'campanhas', 8, 'Aleitamento Materno', 'Dourado', '#ca8a04'),
  (2026, 'campanhas', 9, 'Prevenção ao Suicídio', 'Amarelo', '#eab308'),
  (2026, 'campanhas', 10, 'Câncer de Mama', 'Rosa', '#ec4899'),
  (2026, 'campanhas', 11, 'Câncer de Próstata / Saúde do Homem', 'Azul', '#2563eb'),
  (2026, 'campanhas', 12, 'Prevenção às IST''s', 'Vermelho', '#dc2626');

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

  IF p_ano NOT BETWEEN 2000 AND 2200 OR p_itens IS NULL OR jsonb_typeof(p_itens) <> 'array' THEN
    RAISE EXCEPTION 'Dados da Programação Anual inválidos.';
  END IF;

  SELECT NULLIF(btrim(p.display_name), ''), NULLIF(btrim(p.username), '')
    INTO v_nome, v_nome
    FROM public.profiles p WHERE p.user_id = (select auth.uid()) LIMIT 1;
  SELECT COALESCE(v_nome, 'Usuário não identificado') INTO v_nome;
  SELECT string_agg(ur.role::text, ', ' ORDER BY ur.role::text)
    INTO v_perfis FROM public.user_roles ur WHERE ur.user_id = (select auth.uid());

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_itens)
  LOOP
    v_id := (v_item ->> 'id')::uuid;
    v_versao := (v_item ->> 'versao')::integer;
    v_titulo := btrim(COALESCE(v_item ->> 'titulo', ''));
    v_tema := btrim(COALESCE(v_item ->> 'tema', ''));
    v_descricao := btrim(COALESCE(v_item ->> 'descricao', ''));
    v_cor_nome := btrim(COALESCE(v_item ->> 'cor_nome', ''));
    v_cor_hex := lower(btrim(COALESCE(v_item ->> 'cor_hex', '')));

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