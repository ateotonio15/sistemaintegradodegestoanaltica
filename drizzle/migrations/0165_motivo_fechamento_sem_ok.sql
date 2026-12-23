ALTER TABLE public.movimentacoes
  ADD COLUMN motivo_fechamento_sem_ok text;

ALTER TABLE public.movimentacoes
  ADD CONSTRAINT movimentacoes_motivo_fechamento_sem_ok_valido
  CHECK (
    motivo_fechamento_sem_ok IS NULL
    OR (
      char_length(btrim(motivo_fechamento_sem_ok)) >= 5
      AND char_length(motivo_fechamento_sem_ok) <= 1000
    )
  );

COMMENT ON COLUMN public.movimentacoes.motivo_fechamento_sem_ok IS
  'Motivo informado ao fechar a movimentação sem confirmação da empresa.';

CREATE INDEX movimentacoes_motivo_fechamento_sem_ok_idx
  ON public.movimentacoes (mes_referencia, periodo)
  WHERE motivo_fechamento_sem_ok IS NOT NULL;