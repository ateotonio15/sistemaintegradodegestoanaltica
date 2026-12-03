CREATE TABLE public.boas_festas_envios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL,
  ano int NOT NULL,
  movimentacao_id uuid,
  tipo_movimentacao text,
  destinatarios text NOT NULL DEFAULT '',
  cc text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'enviado',
  erro text,
  enviado_em timestamptz NOT NULL DEFAULT now(),
  UNIQUE (empresa_id, ano)
);
GRANT SELECT ON public.boas_festas_envios TO authenticated;
GRANT ALL ON public.boas_festas_envios TO service_role;
ALTER TABLE public.boas_festas_envios ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin e Cadastro veem envios de Boas Festas" ON public.boas_festas_envios
  FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_role((select auth.uid()), 'comum')));
INSERT INTO public.config_sync (chave, valor) VALUES ('boas_festas_token', encode(extensions.gen_random_bytes(32), 'hex'))
  ON CONFLICT DO NOTHING;