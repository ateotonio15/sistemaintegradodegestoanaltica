DROP POLICY IF EXISTS "Autenticados leem config alertas uber" ON public.uber_alertas_config;
CREATE POLICY "Perfis do Uber leem config alertas uber" ON public.uber_alertas_config
FOR SELECT TO authenticated
USING (
  (select public.has_role((select auth.uid()), 'admin'))
  OR (select public.has_role((select auth.uid()), 'financeiro'))
  OR (select public.has_role((select auth.uid()), 'diretora'))
  OR (select public.has_role((select auth.uid()), 'enfermeira'))
  OR (select public.has_role((select auth.uid()), 'executivo'))
  OR (select public.has_role((select auth.uid()), 'vendas'))
);