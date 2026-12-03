CREATE OR REPLACE FUNCTION public.validar_financeiro_com_anexos()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NEW.data_envio_financeiro IS NULL THEN RETURN NEW; END IF;
 IF TG_OP = 'UPDATE' THEN
   IF NEW.data_envio_financeiro IS NOT DISTINCT FROM OLD.data_envio_financeiro THEN RETURN NEW; END IF;
 END IF;
 IF NOT EXISTS (SELECT 1 FROM public.anexos_movimentacao a WHERE a.movimentacao_id = NEW.id AND a.empresa_id = NEW.empresa_id AND nullif(a.storage_path,'') IS NOT NULL) THEN
   RAISE EXCEPTION 'Anexe os relatórios na movimentação antes de preencher a data "Financeiro".';
 END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.validar_financeiro_com_anexos() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER trg_financeiro_exige_anexos BEFORE INSERT OR UPDATE OF data_envio_financeiro ON public.movimentacoes FOR EACH ROW EXECUTE FUNCTION public.validar_financeiro_com_anexos();