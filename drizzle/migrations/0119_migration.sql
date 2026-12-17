CREATE TABLE public.natal_config (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  mensagem text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);
ALTER TABLE public.natal_config ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON public.natal_config TO authenticated;
CREATE POLICY "natal_config leitura" ON public.natal_config FOR SELECT TO authenticated USING (true);
CREATE POLICY "natal_config admin insere" ON public.natal_config FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "natal_config admin altera" ON public.natal_config FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
INSERT INTO public.natal_config (id) VALUES (true);