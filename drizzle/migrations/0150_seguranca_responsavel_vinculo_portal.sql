CREATE OR REPLACE FUNCTION public.guard_empresa_responsavel_lock()
RETURNS trigger LANGUAGE plpgsql SET search_path TO public AS $$
BEGIN
  IF auth.uid() IS NOT NULL
     AND (NEW.responsavel_user_id IS DISTINCT FROM OLD.responsavel_user_id
          OR NEW.responsavel_contrato IS DISTINCT FROM OLD.responsavel_contrato)
     AND NOT public._lock_liberado('responsavel_contrato') THEN
    RAISE EXCEPTION 'Libere o cadeado do Responsável pelo Contrato para alterar esse campo.';
  END IF;
  RETURN NEW;
END;
$$;

ALTER POLICY "Administradoras manage reajustes_anuais" ON public.reajustes_anuais
USING (public.has_role((SELECT auth.uid()), 'administradoras') AND empresa_id IN (SELECT eu.empresa_id FROM public.empresa_usuarios eu WHERE eu.user_id = (SELECT auth.uid())))
WITH CHECK (public.has_role((SELECT auth.uid()), 'administradoras') AND empresa_id IN (SELECT eu.empresa_id FROM public.empresa_usuarios eu WHERE eu.user_id = (SELECT auth.uid())));
ALTER POLICY "Comum responsavel manage reajustes_anuais" ON public.reajustes_anuais
USING (public.has_role((SELECT auth.uid()), 'comum') AND empresa_id IN (SELECT eu.empresa_id FROM public.empresa_usuarios eu WHERE eu.user_id = (SELECT auth.uid())))
WITH CHECK (public.has_role((SELECT auth.uid()), 'comum') AND empresa_id IN (SELECT eu.empresa_id FROM public.empresa_usuarios eu WHERE eu.user_id = (SELECT auth.uid())));
ALTER POLICY "User view linked movimentacoes" ON public.movimentacoes
USING (empresa_id IN (SELECT eu.empresa_id FROM public.empresa_usuarios eu WHERE eu.user_id = (SELECT auth.uid())));
ALTER POLICY "User update linked movimentacoes" ON public.movimentacoes
USING ((public.has_role((SELECT auth.uid()), 'comum') OR public.has_role((SELECT auth.uid()), 'administradoras')) AND empresa_id IN (SELECT eu.empresa_id FROM public.empresa_usuarios eu WHERE eu.user_id = (SELECT auth.uid())));
ALTER POLICY "Hist reajuste leitura" ON public.reajustes_historico
USING (public.has_role((SELECT auth.uid()), 'admin') OR public.has_role((SELECT auth.uid()), 'diretora') OR public.has_role((SELECT auth.uid()), 'financeiro') OR public.has_role((SELECT auth.uid()), 'visualizacao') OR empresa_id IN (SELECT eu.empresa_id FROM public.empresa_usuarios eu WHERE eu.user_id = (SELECT auth.uid())));

ALTER TABLE public.email_rastreamentos ADD COLUMN IF NOT EXISTS user_id uuid;
COMMENT ON COLUMN public.email_rastreamentos.user_id IS 'Usuário autenticado que enviou o e-mail. Envios antigos sem autoria confirmada permanecem nulos.';
CREATE INDEX IF NOT EXISTS email_rastreamentos_user_id_idx ON public.email_rastreamentos(user_id);