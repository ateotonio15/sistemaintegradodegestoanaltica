ALTER TABLE public.anexos_financeiro
  ADD COLUMN IF NOT EXISTS lote text,
  ADD COLUMN IF NOT EXISTS competencia_cobranca text,
  ADD COLUMN IF NOT EXISTS conteudo_sha256 text;
CREATE INDEX IF NOT EXISTS idx_anexos_fin_mov_sha ON public.anexos_financeiro (financeiro_movimentacao_id, conteudo_sha256);

CREATE TABLE public.robo_faturamento_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  funcao text NOT NULL,
  codigo_contrato text,
  competencia_movimentacao text,
  periodo text,
  lote text,
  status_http integer NOT NULL,
  resultado text NOT NULL,
  anexo_id uuid,
  financeiro_movimentacao_id uuid,
  correlation_id text
);
GRANT ALL ON public.robo_faturamento_log TO service_role;
ALTER TABLE public.robo_faturamento_log ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.robo_status_faturamento(p_mov uuid)
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_emp uuid; v_mes text; v_per text; v_status text;
BEGIN
  SELECT empresa_id, mes_referencia, periodo INTO v_emp, v_mes, v_per FROM financeiro_movimentacoes WHERE id = p_mov;
  IF v_emp IS NULL THEN RETURN NULL; END IF;
  SELECT s.status INTO v_status FROM integracao._status_faturamento_core(v_mes) s
   WHERE s.empresa_id = v_emp AND s.periodo IS NOT DISTINCT FROM v_per LIMIT 1;
  RETURN v_status;
END $$;
REVOKE EXECUTE ON FUNCTION public.robo_status_faturamento(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.robo_status_faturamento(uuid) TO service_role;