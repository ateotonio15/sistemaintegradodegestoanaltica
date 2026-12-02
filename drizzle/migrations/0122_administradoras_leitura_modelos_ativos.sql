DROP POLICY IF EXISTS "Ler modelos" ON public.email_modelos;
CREATE POLICY "Ler modelos" ON public.email_modelos FOR SELECT TO authenticated USING (
  (SELECT public.has_role((SELECT auth.uid()), 'admin'))
  OR (SELECT public.has_role((SELECT auth.uid()), 'comum'))
  OR (status = 'ativo' AND (SELECT public.has_role((SELECT auth.uid()), 'administradoras')))
);