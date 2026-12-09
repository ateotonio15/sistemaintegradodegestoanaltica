CREATE TABLE public.portal_acessos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL UNIQUE REFERENCES public.empresas(id) ON DELETE CASCADE,
  usuario text NOT NULL,
  senha_inicial text NOT NULL,
  email_destino text,
  rastreamento_id uuid,
  enviado_em timestamptz,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_por uuid
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.portal_acessos TO authenticated;
GRANT ALL ON public.portal_acessos TO service_role;
ALTER TABLE public.portal_acessos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Cadastro e admin leem acessos do portal" ON public.portal_acessos FOR SELECT TO authenticated
USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'comum') OR public.has_role(auth.uid(),'administradoras'));
CREATE POLICY "Cadastro e admin incluem acessos do portal" ON public.portal_acessos FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'comum') OR public.has_role(auth.uid(),'administradoras'));
CREATE POLICY "Cadastro e admin alteram acessos do portal" ON public.portal_acessos FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'comum') OR public.has_role(auth.uid(),'administradoras'))
WITH CHECK (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'comum') OR public.has_role(auth.uid(),'administradoras'));
CREATE POLICY "Cadastro e admin excluem acessos do portal" ON public.portal_acessos FOR DELETE TO authenticated
USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'comum') OR public.has_role(auth.uid(),'administradoras'));