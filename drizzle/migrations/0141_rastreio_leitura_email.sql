CREATE TABLE public.email_rastreamentos (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 envio_id uuid,
 movimentacao_id uuid,
 empresa_id uuid,
 contrato text,
 competencia text,
 periodo text,
 assunto text,
 destinatarios text NOT NULL DEFAULT '',
 link text,
 criado_em timestamptz NOT NULL DEFAULT now(),
 aberto_em timestamptz,
 aberto_vezes integer NOT NULL DEFAULT 0,
 cliques integer NOT NULL DEFAULT 0,
 ultimo_evento_em timestamptz,
 primeiro_user_agent text,
 ultimo_user_agent text,
 suspeito boolean NOT NULL DEFAULT false
);
GRANT SELECT ON public.email_rastreamentos TO authenticated;
GRANT ALL ON public.email_rastreamentos TO service_role;
ALTER TABLE public.email_rastreamentos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Ler rastreios conforme movimentacao ou empresa" ON public.email_rastreamentos FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.movimentacoes m WHERE m.id = movimentacao_id) OR EXISTS(SELECT 1 FROM public.empresas e WHERE e.id = empresa_id));
CREATE INDEX email_rastreamentos_movimento ON public.email_rastreamentos(movimentacao_id, criado_em DESC);
CREATE INDEX email_rastreamentos_envio ON public.email_rastreamentos(envio_id);