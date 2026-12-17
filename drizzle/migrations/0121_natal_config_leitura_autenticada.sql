DROP POLICY IF EXISTS "natal_config leitura" ON public.natal_config;
CREATE POLICY "natal_config leitura" ON public.natal_config FOR SELECT TO authenticated USING ((select auth.uid()) IS NOT NULL);
REVOKE ALL ON public.natal_config FROM anon;