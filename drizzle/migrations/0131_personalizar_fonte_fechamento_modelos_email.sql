ALTER TABLE public.email_modelos
  ADD COLUMN fonte text NOT NULL DEFAULT 'Arial',
  ADD COLUMN fechamento text;

ALTER TABLE public.email_modelos
  ADD CONSTRAINT email_modelos_fonte_valida
  CHECK (fonte IN ('Arial', 'Times New Roman', 'Georgia', 'Verdana', 'Calibri'));

CREATE OR REPLACE FUNCTION public.email_modelo_versionar()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE v_nome text;
BEGIN
  SELECT display_name INTO v_nome FROM public.profiles WHERE user_id = auth.uid();
  IF TG_OP = 'INSERT' THEN
    NEW.versao := 1; NEW.utilizado := false;
    NEW.criado_por := auth.uid(); NEW.criado_por_nome := v_nome; NEW.criado_em := now();
  ELSE
    NEW.criado_por := OLD.criado_por; NEW.criado_por_nome := OLD.criado_por_nome; NEW.criado_em := OLD.criado_em;
    IF auth.uid() IS NOT NULL THEN NEW.utilizado := OLD.utilizado; END IF;
    IF (NEW.nome, NEW.descricao, NEW.cenario, NEW.destino, NEW.assunto, NEW.corpo, NEW.anexos_esperados, NEW.cc_padrao, NEW.assinatura_tipo, NEW.assinatura_texto, NEW.fonte, NEW.fechamento, NEW.status)
       IS NOT DISTINCT FROM (OLD.nome, OLD.descricao, OLD.cenario, OLD.destino, OLD.assunto, OLD.corpo, OLD.anexos_esperados, OLD.cc_padrao, OLD.assinatura_tipo, OLD.assinatura_texto, OLD.fonte, OLD.fechamento, OLD.status) THEN
      NEW.versao := OLD.versao; RETURN NEW;
    END IF;
    NEW.versao := OLD.versao + 1;
  END IF;
  NEW.atualizado_em := now(); NEW.atualizado_por := auth.uid(); NEW.atualizado_por_nome := v_nome;
  RETURN NEW;
END $function$;