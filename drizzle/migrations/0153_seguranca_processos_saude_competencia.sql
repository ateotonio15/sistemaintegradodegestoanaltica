-- 1) Processos de contrato: mesmos perfis da política de inserção do histórico.
CREATE OR REPLACE FUNCTION public.registrar_movimentacao_processo(p_processo_id uuid, p_acao text, p_setor_destino text DEFAULT NULL::text, p_status_novo text DEFAULT NULL::text, p_resultado_novo text DEFAULT NULL::text, p_responsavel_id uuid DEFAULT NULL::uuid, p_responsavel_nome text DEFAULT NULL::text, p_observacao text DEFAULT NULL::text, p_detalhes jsonb DEFAULT '{}'::jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_proc public.contrato_processos;
  v_nome text;
  v_id uuid;
BEGIN
  -- sec-guard
  IF auth.uid() IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.user_roles
     WHERE user_id = auth.uid()
       AND role IN ('admin','comum','vendas','diretora','financeiro','administradoras')
  ) THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  SELECT * INTO v_proc FROM public.contrato_processos WHERE id = p_processo_id;
  IF v_proc.id IS NULL THEN
    RAISE EXCEPTION 'Processo não encontrado';
  END IF;

  SELECT display_name INTO v_nome FROM public.profiles WHERE user_id = auth.uid();

  INSERT INTO public.contrato_processo_movimentacoes (
    processo_id, acao, setor_origem, setor_destino,
    status_anterior, status_novo, resultado_anterior, resultado_novo,
    responsavel_id, responsavel_nome, observacao, detalhes, user_id, user_nome
  ) VALUES (
    p_processo_id, p_acao, v_proc.setor_atual, p_setor_destino,
    v_proc.status_geral, p_status_novo, v_proc.resultado_final, p_resultado_novo,
    p_responsavel_id, p_responsavel_nome, p_observacao, COALESCE(p_detalhes, '{}'::jsonb),
    auth.uid(), v_nome
  ) RETURNING id INTO v_id;

  RETURN v_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.registrar_movimentacao_processo(p_processo_id uuid, p_acao text, p_setor_destino text DEFAULT NULL::text, p_status_novo text DEFAULT NULL::text, p_resultado_novo text DEFAULT NULL::text, p_responsavel_id uuid DEFAULT NULL::uuid, p_responsavel_nome text DEFAULT NULL::text, p_observacao text DEFAULT NULL::text, p_detalhes jsonb DEFAULT '{}'::jsonb, p_status_detalhado text DEFAULT NULL::text, p_proxima_acao text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_proc public.contrato_processos;
  v_nome text;
  v_id uuid;
BEGIN
  -- sec-guard
  IF auth.uid() IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.user_roles
     WHERE user_id = auth.uid()
       AND role IN ('admin','comum','vendas','diretora','financeiro','administradoras')
  ) THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  SELECT * INTO v_proc FROM public.contrato_processos WHERE id = p_processo_id;
  IF v_proc.id IS NULL THEN
    RAISE EXCEPTION 'Processo não encontrado';
  END IF;

  SELECT display_name INTO v_nome FROM public.profiles WHERE user_id = auth.uid();

  INSERT INTO public.contrato_processo_movimentacoes (
    processo_id, acao, setor_origem, setor_destino,
    status_anterior, status_novo, status_detalhado_anterior, status_detalhado_novo,
    resultado_anterior, resultado_novo,
    responsavel_id, responsavel_nome, observacao, detalhes, user_id, user_nome
  ) VALUES (
    p_processo_id, p_acao, v_proc.setor_atual, p_setor_destino,
    v_proc.status_geral, p_status_novo, v_proc.status, p_status_detalhado,
    v_proc.resultado_final, p_resultado_novo,
    p_responsavel_id, p_responsavel_nome, p_observacao, COALESCE(p_detalhes, '{}'::jsonb),
    auth.uid(), v_nome
  ) RETURNING id INTO v_id;

  IF p_proxima_acao IS NOT NULL THEN
    UPDATE public.contrato_processos SET proxima_acao = p_proxima_acao, updated_at = now()
     WHERE id = p_processo_id;
  END IF;

  RETURN v_id;
END;
$function$;

-- 2) Total de atendidos: sempre a contagem real das triagens da ação.
CREATE OR REPLACE FUNCTION public.guard_acao_saude_total_atendidos()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  NEW.total_atendidos := (SELECT COUNT(*) FROM public.triagens WHERE acao_id = NEW.id);
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.guard_acao_saude_total_atendidos() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_guard_acao_saude_total_atendidos ON public.acoes_saude;
CREATE TRIGGER trg_guard_acao_saude_total_atendidos
  BEFORE INSERT OR UPDATE ON public.acoes_saude
  FOR EACH ROW EXECUTE FUNCTION public.guard_acao_saude_total_atendidos();

-- 3) Primeira competência: roda com o acesso de quem chama (RLS de empresas);
--    sem acesso à empresa, não devolve nada.
CREATE OR REPLACE FUNCTION public.calcular_primeira_competencia(p_empresa_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY INVOKER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_emp record;
  v_data_impl date;
  v_dia_corte int;
  v_periodo_fim int;
  v_ano int;
  v_mes int;
BEGIN
  SELECT data_implantacao, tipo_movimentacao, periodo_movimentacao,
         dia_movimentacao, data_corte, tipo_contrato
    INTO v_emp
  FROM public.empresas
  WHERE id = p_empresa_id;
  IF NOT FOUND THEN RETURN NULL; END IF;

  v_data_impl := COALESCE(v_emp.data_implantacao, CURRENT_DATE);

  IF v_emp.tipo_movimentacao = 'Fechada' AND v_emp.periodo_movimentacao IS NOT NULL THEN
    v_periodo_fim := COALESCE(NULLIF(split_part(v_emp.periodo_movimentacao, '-', 2), '')::int, 30);
    v_dia_corte := v_periodo_fim;
  ELSIF v_emp.data_corte IS NOT NULL THEN
    v_dia_corte := v_emp.data_corte;
  ELSIF v_emp.dia_movimentacao IS NOT NULL THEN
    v_dia_corte := v_emp.dia_movimentacao;
  ELSE
    v_dia_corte := 30;
  END IF;

  v_ano := EXTRACT(YEAR FROM v_data_impl)::int;
  v_mes := EXTRACT(MONTH FROM v_data_impl)::int;

  IF EXTRACT(DAY FROM v_data_impl)::int > v_dia_corte THEN
    v_mes := v_mes + 1;
    IF v_mes > 12 THEN
      v_mes := 1;
      v_ano := v_ano + 1;
    END IF;
  END IF;

  RETURN to_char(make_date(v_ano, v_mes, 1), 'YYYY-MM');
END;
$function$;