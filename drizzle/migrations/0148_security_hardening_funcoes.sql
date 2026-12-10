-- Add caller checks at the top of existing privileged functions
DO $mig$
DECLARE r record; f record; d text;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('ensure_plantao_empresa', 'IF auth.uid() IS NOT NULL AND NOT (public.has_any_role(auth.uid())) THEN RAISE EXCEPTION ''Sem permissão''; END IF;'),
    ('executar_validacao_cruzada', 'IF auth.uid() IS NOT NULL AND NOT (public.has_any_role(auth.uid())) THEN RAISE EXCEPTION ''Sem permissão''; END IF;'),
    ('registrar_movimentacao_processo', 'IF auth.uid() IS NOT NULL AND NOT (public.has_any_role(auth.uid())) THEN RAISE EXCEPTION ''Sem permissão''; END IF;'),
    ('processar_contratos_suspensos', 'IF auth.uid() IS NOT NULL AND NOT (public.has_any_role(auth.uid())) THEN RAISE EXCEPTION ''Sem permissão''; END IF;'),
    ('ativar_contratos_pendentes', 'IF auth.uid() IS NOT NULL AND NOT (public.has_any_role(auth.uid())) THEN RAISE EXCEPTION ''Sem permissão''; END IF;'),
    ('status_faturamento_competencia', 'IF auth.uid() IS NOT NULL AND NOT (public.has_any_role(auth.uid())) THEN RAISE EXCEPTION ''Sem permissão''; END IF;'),
    ('calcular_primeira_competencia', 'IF auth.uid() IS NOT NULL AND NOT (public.has_any_role(auth.uid())) THEN RAISE EXCEPTION ''Sem permissão''; END IF;'),
    ('simular_redistribuicao_ferias', 'IF auth.uid() IS NOT NULL AND NOT (public.has_role(auth.uid(),''admin''::app_role) OR public.has_role(auth.uid(),''diretora''::app_role) OR public.has_role(auth.uid(),''comum''::app_role)) THEN RAISE EXCEPTION ''Sem permissão''; END IF;'),
    ('cancelar_ferias_cadastro', 'IF auth.uid() IS NULL OR NOT public.has_any_role(auth.uid()) THEN RAISE EXCEPTION ''Sem permissão para cancelar férias''; END IF;'),
    ('criar_ferias_cadastro', 'IF auth.uid() IS NOT NULL AND NOT (public.has_role(auth.uid(),''admin''::app_role) OR public.has_role(auth.uid(),''diretora''::app_role)) AND p_user_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION ''Você só pode programar as próprias férias''; END IF;'),
    ('reatribuir_ferias_empresa', 'IF auth.uid() IS NOT NULL AND NOT (public.has_role(auth.uid(),''admin''::app_role) OR public.has_role(auth.uid(),''diretora''::app_role)) AND NOT EXISTS (SELECT 1 FROM public.ferias_cadastro_empresas fce JOIN public.ferias_cadastro f ON f.id = fce.ferias_id WHERE fce.id = p_fce_id AND f.responsavel_original_user_id = auth.uid()) THEN RAISE EXCEPTION ''Você só pode reatribuir empresas das próprias férias''; END IF;')
  ) AS t(nome, guarda) LOOP
    FOR f IN SELECT oid FROM pg_proc WHERE proname = r.nome AND pronamespace = 'public'::regnamespace LOOP
      d := pg_get_functiondef(f.oid);
      IF position('-- sec-guard' in d) > 0 THEN CONTINUE; END IF;
      d := regexp_replace(d, E'\nBEGIN\\s*\n', E'\nBEGIN\n  -- sec-guard\n  ' || r.guarda || E'\n', 'i');
      IF position('-- sec-guard' in d) = 0 THEN RAISE EXCEPTION 'guard not inserted in %', r.nome; END IF;
      EXECUTE d;
    END LOOP;
  END LOOP;
END $mig$;
-- Internal/cron-only helpers: no direct client execution
REVOKE EXECUTE ON FUNCTION public.processar_avaliacoes_envios() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public._criar_alerta_reajuste_role(uuid,text,text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.processar_retorno_ferias() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public._historico_nome_usuario(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.aplicar_ferias_programadas() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.gerar_primeira_cobranca_financeira(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public._log_reajuste(uuid,text,text,jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public._log_processo_evento(uuid,text,text,jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public._log_impl(uuid,text,jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.vincular_empresas_por_responsavel() FROM PUBLIC, anon, authenticated;

-- Role helpers only answer about the caller (service/cron context has no auth.uid())
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT (auth.uid() IS NULL OR _user_id = auth.uid()) AND EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
      AND (role = _role OR (_role = 'comum'::app_role AND role = 'administradoras'::app_role))
  )
$$;
CREATE OR REPLACE FUNCTION public.has_any_role(_user_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT _user_id IS NOT NULL AND (auth.uid() IS NULL OR _user_id = auth.uid())
     AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id)
$$;
CREATE OR REPLACE FUNCTION public.has_uea_access(_user_id uuid, _nivel text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT (auth.uid() IS NULL OR _user_id = auth.uid()) AND (
    public.has_role(_user_id, 'admin')
    OR EXISTS (
      SELECT 1 FROM public.uea_permissoes p
      WHERE p.user_id = _user_id
        AND ((_nivel = 'editar' AND p.pode_editar)
          OR (_nivel <> 'editar' AND (p.pode_visualizar OR p.pode_editar)))
    ));
$$;
CREATE OR REPLACE FUNCTION public.can_access_honda_exclusoes(_user_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT (auth.uid() IS NULL OR _user_id = auth.uid()) AND (
    public.has_role(_user_id, 'admin'::app_role)
    OR public.has_role(_user_id, 'diretora'::app_role)
    OR (
      (public.has_role(_user_id, 'comum'::app_role)
        OR public.has_role(_user_id, 'administradoras'::app_role)
        OR public.has_role(_user_id, 'financeiro'::app_role)
        OR public.has_role(_user_id, 'executivo'::app_role))
      AND EXISTS (
        SELECT 1 FROM public.empresa_usuarios eu
        WHERE eu.user_id = _user_id
          AND eu.empresa_id IN ('b781e041-6196-4e72-a9ba-1a76e2346e58'::uuid,
                                '8e56bc80-cd49-4b12-ba0d-2c3d99f899a2'::uuid,
                                'df333ade-1a6e-4bae-917d-1655c4ac4523'::uuid))
    ));
$$;
CREATE OR REPLACE FUNCTION public.get_user_display_names(_ids uuid[])
 RETURNS TABLE(user_id uuid, display_name text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT p.user_id, COALESCE(p.display_name, p.username, '') AS display_name
  FROM public.profiles p
  WHERE p.user_id = ANY(_ids)
    AND (auth.uid() IS NULL OR public.has_any_role(auth.uid()))
$$;
CREATE OR REPLACE FUNCTION public.get_cadastro_workload()
 RETURNS TABLE(user_id uuid, display_name text, empresas bigint, implantacoes bigint)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT p.user_id,
         COALESCE(p.display_name,'Sem nome') AS display_name,
         (SELECT count(*) FROM public.empresas e
            WHERE e.responsavel_user_id = p.user_id AND e.status_empresa = 'Ativa') AS empresas,
         (SELECT count(*) FROM public.implantacoes_contratos i
            WHERE i.responsavel_cadastro_user_id = p.user_id
              AND i.status NOT IN ('implantado','rejeitado')) AS implantacoes
  FROM public.profiles p
  INNER JOIN public.user_roles ur ON ur.user_id = p.user_id AND ur.role = 'comum'::app_role
  WHERE auth.uid() IS NULL
     OR public.has_role(auth.uid(),'admin'::app_role)
     OR public.has_role(auth.uid(),'diretora'::app_role)
     OR public.has_role(auth.uid(),'comum'::app_role)
  ORDER BY display_name;
$$;

-- Dashboard: role-checked wrapper around the existing query
ALTER FUNCTION public.dashboard_movimentacoes(text,text) RENAME TO _dashboard_movimentacoes_core;
REVOKE EXECUTE ON FUNCTION public._dashboard_movimentacoes_core(text,text) FROM PUBLIC, anon, authenticated;
CREATE FUNCTION public.dashboard_movimentacoes(p_mes_ini text, p_mes_fim text)
 RETURNS TABLE(id uuid, empresa_id uuid, mes_referencia text, periodo text, data_envio_empresa date, data_envio_financeiro date, empresa_nome text, tipo_movimentacao text, responsavel_contrato text, responsavel_user_id uuid)
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_any_role(auth.uid()) THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  RETURN QUERY SELECT c.* FROM public._dashboard_movimentacoes_core(p_mes_ini, p_mes_fim) c;
END;
$$;

-- Client-callable functions: never anonymous
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT p.oid::regprocedure AS f FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace AND p.proname IN (
      'has_role','has_any_role','has_uea_access','can_access_honda_exclusoes','get_user_display_names',
      'get_cadastro_workload','simular_redistribuicao_ferias','calcular_primeira_competencia',
      'status_faturamento_competencia','dashboard_movimentacoes','ensure_plantao_empresa',
      'cancelar_ferias_cadastro','criar_ferias_cadastro','reatribuir_ferias_empresa','remover_prioridade_maxima',
      'executar_validacao_cruzada','registrar_movimentacao_processo','processar_contratos_suspensos','ativar_contratos_pendentes')
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon', r.f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', r.f);
  END LOOP;
END $$;

-- Sales users cannot set director/cadastro outcome statuses directly
CREATE OR REPLACE FUNCTION public.guard_implantacao_status()
 RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path TO 'public'
AS $$
BEGIN
  IF current_user = 'authenticated'
     AND NEW.status IS DISTINCT FROM OLD.status
     AND NEW.status::text IN ('aprovado_diretoria','em_analise_diretoria','enviado_cadastro','implantado','rejeitado','necessita_correcao')
     AND NOT (public.has_role(auth.uid(),'admin'::app_role) OR public.has_role(auth.uid(),'diretora'::app_role) OR public.has_role(auth.uid(),'comum'::app_role)) THEN
    RAISE EXCEPTION 'Esse status só pode ser definido pela etapa responsável.';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_guard_implantacao_status ON public.implantacoes_contratos;
CREATE TRIGGER trg_guard_implantacao_status BEFORE UPDATE ON public.implantacoes_contratos
  FOR EACH ROW EXECUTE FUNCTION public.guard_implantacao_status();

-- Movement attachments must point to a real uploaded file
CREATE OR REPLACE FUNCTION public._anexo_movimentacao_existe(_path text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public', 'storage'
AS $$ SELECT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'anexos-movimentacoes' AND o.name = _path) $$;
REVOKE EXECUTE ON FUNCTION public._anexo_movimentacao_existe(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._anexo_movimentacao_existe(text) TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.guard_anexo_movimentacao_arquivo()
 RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path TO 'public'
AS $$
BEGIN
  IF current_user = 'authenticated' AND NOT public._anexo_movimentacao_existe(NEW.storage_path) THEN
    RAISE EXCEPTION 'Arquivo do anexo não encontrado.';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_guard_anexo_movimentacao_arquivo ON public.anexos_movimentacao;
CREATE TRIGGER trg_guard_anexo_movimentacao_arquivo BEFORE INSERT OR UPDATE OF storage_path ON public.anexos_movimentacao
  FOR EACH ROW EXECUTE FUNCTION public.guard_anexo_movimentacao_arquivo();

-- Contract-owner lock enforced server-side
CREATE TABLE IF NOT EXISTS public.lock_desbloqueios (
  user_id uuid NOT NULL,
  lock_key text NOT NULL,
  expira_em timestamptz NOT NULL,
  PRIMARY KEY (user_id, lock_key)
);
ALTER TABLE public.lock_desbloqueios ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lock_desbloqueios FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.verify_lock_password(_lock_key text, _password text)
 RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions'
AS $$
DECLARE _hash text;
BEGIN
  SELECT password_hash INTO _hash FROM public.security_locks WHERE lock_key = _lock_key;
  IF _hash IS NULL OR extensions.crypt(_password, _hash) <> _hash THEN RETURN false; END IF;
  IF auth.uid() IS NOT NULL THEN
    INSERT INTO public.lock_desbloqueios(user_id, lock_key, expira_em)
    VALUES (auth.uid(), _lock_key, now() + interval '30 minutes')
    ON CONFLICT (user_id, lock_key) DO UPDATE SET expira_em = EXCLUDED.expira_em;
  END IF;
  RETURN true;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.verify_lock_password(text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.verify_lock_password(text,text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public._lock_liberado(_lock_key text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT EXISTS (SELECT 1 FROM public.lock_desbloqueios d WHERE d.user_id = auth.uid() AND d.lock_key = _lock_key AND d.expira_em > now()) $$;
REVOKE EXECUTE ON FUNCTION public._lock_liberado(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._lock_liberado(text) TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.guard_empresa_responsavel_lock()
 RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path TO 'public'
AS $$
BEGIN
  IF current_user = 'authenticated'
     AND (NEW.responsavel_user_id IS DISTINCT FROM OLD.responsavel_user_id)
     AND NOT public._lock_liberado('responsavel_contrato') THEN
    RAISE EXCEPTION 'Libere o cadeado do Responsável pelo Contrato para alterar esse campo.';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_guard_empresa_responsavel_lock ON public.empresas;
CREATE TRIGGER trg_guard_empresa_responsavel_lock BEFORE UPDATE ON public.empresas
  FOR EACH ROW EXECUTE FUNCTION public.guard_empresa_responsavel_lock();