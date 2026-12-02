CREATE TABLE public.plantao_bi_dicionario (
  chave text PRIMARY KEY,
  motivo text NOT NULL,
  especialidade text,
  origem text NOT NULL DEFAULT 'validacao_humana',
  aprovado_por uuid NOT NULL,
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.plantao_bi_dicionario TO authenticated;
GRANT ALL ON public.plantao_bi_dicionario TO service_role;
ALTER TABLE public.plantao_bi_dicionario ENABLE ROW LEVEL SECURITY;
CREATE POLICY plantao_bi_dicionario_read ON public.plantao_bi_dicionario FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'executivo'));
CREATE TABLE public.plantao_bi_classificacao_historico (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  atendimento_id uuid NOT NULL REFERENCES public.plantoes_atendimentos(id),
  usuario_id uuid NOT NULL,
  perfil text NOT NULL,
  anterior jsonb NOT NULL,
  novo jsonb NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.plantao_bi_classificacao_historico TO authenticated;
GRANT ALL ON public.plantao_bi_classificacao_historico TO service_role;
ALTER TABLE public.plantao_bi_classificacao_historico ENABLE ROW LEVEL SECURITY;
CREATE INDEX plantao_bi_hist_atendimento_idx ON public.plantao_bi_classificacao_historico(atendimento_id,criado_em DESC);
CREATE POLICY plantao_bi_hist_read ON public.plantao_bi_classificacao_historico FOR SELECT TO authenticated USING ((public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'executivo')) AND EXISTS(SELECT 1 FROM public.plantoes_atendimentos a WHERE a.id=atendimento_id));
CREATE FUNCTION public.plantao_bi_log_classificacao() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NEW.classificacao_origem='manual' AND (NEW.motivo,NEW.especialidade,NEW.classificacao_origem) IS DISTINCT FROM (OLD.motivo,OLD.especialidade,OLD.classificacao_origem) AND auth.uid() IS NOT NULL AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'executivo')) THEN
    INSERT INTO public.plantao_bi_classificacao_historico(atendimento_id,usuario_id,perfil,anterior,novo) VALUES (NEW.id,auth.uid(),CASE WHEN public.has_role(auth.uid(),'admin') THEN 'admin' ELSE 'executivo' END,jsonb_build_object('motivo',OLD.motivo,'especialidade',OLD.especialidade,'origem',OLD.classificacao_origem),jsonb_build_object('motivo',NEW.motivo,'especialidade',NEW.especialidade,'origem','validacao_humana'));
    IF NEW.motivo IS NOT NULL THEN
      INSERT INTO public.plantao_bi_dicionario(chave,motivo,especialidade,aprovado_por) VALUES (md5(coalesce(NEW.assunto,'') || chr(31) || coalesce(NEW.observacao,'')),NEW.motivo,NEW.especialidade,auth.uid()) ON CONFLICT(chave) DO UPDATE SET motivo=EXCLUDED.motivo,especialidade=EXCLUDED.especialidade,aprovado_por=EXCLUDED.aprovado_por,atualizado_em=now();
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.plantao_bi_log_classificacao() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER plantao_bi_classificacao_log AFTER UPDATE OF motivo,especialidade,classificacao_origem ON public.plantoes_atendimentos FOR EACH ROW EXECUTE FUNCTION public.plantao_bi_log_classificacao();