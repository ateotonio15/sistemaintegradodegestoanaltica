DO $migration$
DECLARE v_definition text;
BEGIN
  SELECT pg_get_functiondef('public.ativar_contratos_pendentes()'::regprocedure) INTO v_definition;
  IF position('IF auth.uid() IS NOT NULL AND NOT (public.has_any_role(auth.uid())) THEN RAISE EXCEPTION ''Sem permissão''; END IF;' IN v_definition) = 0 THEN
    RAISE EXCEPTION 'A definição da ativação mudou; revise antes de aplicar.';
  END IF;
  v_definition := replace(v_definition,
    'IF auth.uid() IS NOT NULL AND NOT (public.has_any_role(auth.uid())) THEN RAISE EXCEPTION ''Sem permissão''; END IF;',
    'IF auth.uid() IS NOT NULL AND NOT (public.has_role(auth.uid(), ''admin'') OR public.has_role(auth.uid(), ''financeiro'')) THEN RAISE EXCEPTION ''Sem permissão''; END IF;');
  EXECUTE v_definition;
END;
$migration$;
SELECT cron.schedule('ativar-contratos-pendentes-diario', '0 8 * * *', 'SELECT public.ativar_contratos_pendentes();');