DROP POLICY "natal_config admin insere" ON public.natal_config;
DROP POLICY "natal_config admin altera" ON public.natal_config;
CREATE POLICY "natal_config admin insere" ON public.natal_config FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::app_role)));
CREATE POLICY "natal_config admin altera" ON public.natal_config FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'::app_role))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::app_role)));