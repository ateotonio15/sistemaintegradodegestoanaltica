ALTER TABLE public.config_convite ADD COLUMN dia_evento date, ADD COLUMN local_evento text NOT NULL DEFAULT '' CHECK (length(local_evento) <= 300);
COMMENT ON COLUMN public.config_convite.dia_evento IS 'Dia do evento, independente do período de exibição do convite.';
COMMENT ON COLUMN public.config_convite.local_evento IS 'Local informado pelo administrador para exibir no convite.';