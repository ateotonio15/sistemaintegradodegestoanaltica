CREATE OR REPLACE FUNCTION public.sync_empresa_responsavel()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF OLD.responsavel_user_id IS NOT DISTINCT FROM NEW.responsavel_user_id THEN
      RETURN NEW;
    END IF;
    IF OLD.responsavel_user_id IS NOT NULL THEN
      DELETE FROM public.empresa_usuarios WHERE empresa_id = NEW.id AND user_id = OLD.responsavel_user_id;
    END IF;
  END IF;
  IF NEW.responsavel_user_id IS NOT NULL THEN
    INSERT INTO public.empresa_usuarios (empresa_id, user_id)
    VALUES (NEW.id, NEW.responsavel_user_id) ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;