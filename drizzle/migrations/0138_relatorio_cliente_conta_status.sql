DO $$ DECLARE d text; BEGIN
 SELECT pg_get_functiondef('integracao._status_faturamento_core(text)'::regprocedure) INTO d;
 IF position('''relatório do cliente (gerado)''' in d)=0 THEN RAISE EXCEPTION 'Regra de status mudou'; END IF;
 EXECUTE replace(d,'where lower(an.origem) not in (''retroativo'', ''reajuste'', ''relatório do cliente (gerado)'')','where lower(an.origem) not in (''retroativo'', ''reajuste'')');
END $$;