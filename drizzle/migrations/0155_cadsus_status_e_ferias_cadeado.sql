ALTER TABLE public.cpf_validacoes DROP CONSTRAINT cpf_validacoes_status_check;
ALTER TABLE public.cpf_validacoes ADD CONSTRAINT cpf_validacoes_status_check CHECK (status IN (
  'validado_oficial','divergencia','nao_localizado','situacao_atencao','indisponivel','sem_data_nasc',
  'cns_preenchido','cns_conferido','cns_divergente','correcao_cns'));

-- O cadeado continua valendo para qualquer alteração feita pelo usuário. A única exceção são
-- as rotinas de férias, que têm as próprias regras de permissão: a troca é aceita somente
-- quando o UPDATE parte de dentro de uma delas (lido da pilha de chamadas, que o cliente não
-- consegue forjar).
CREATE OR REPLACE FUNCTION public.guard_empresa_responsavel_lock()
RETURNS trigger LANGUAGE plpgsql SET search_path TO public AS $$
DECLARE
  v_pilha text;
BEGIN
  IF auth.uid() IS NOT NULL
     AND (NEW.responsavel_user_id IS DISTINCT FROM OLD.responsavel_user_id
          OR NEW.responsavel_contrato IS DISTINCT FROM OLD.responsavel_contrato)
     AND NOT public._lock_liberado('responsavel_contrato') THEN
    GET DIAGNOSTICS v_pilha = PG_CONTEXT;
    IF v_pilha !~ 'function (public\.)?(criar_ferias_cadastro|reatribuir_ferias_empresa|cancelar_ferias_cadastro|aplicar_ferias_programadas|processar_retorno_ferias|trg_ferias_check_retorno)\(' THEN
      RAISE EXCEPTION 'Libere o cadeado do Responsável pelo Contrato para alterar esse campo.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;