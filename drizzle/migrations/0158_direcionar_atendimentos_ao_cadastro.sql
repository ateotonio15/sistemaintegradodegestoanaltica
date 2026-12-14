CREATE OR REPLACE FUNCTION public.atendimento_forcar_cadastro()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.setor_destino := 'cadastro';
  IF TG_OP = 'INSERT' THEN
    NEW.setor_original := 'cadastro';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_atendimento_forcar_cadastro ON public.atendimentos;
CREATE TRIGGER trg_atendimento_forcar_cadastro
BEFORE INSERT OR UPDATE OF setor_destino, setor_original ON public.atendimentos
FOR EACH ROW
EXECUTE FUNCTION public.atendimento_forcar_cadastro();

UPDATE public.atendimentos
SET setor_destino = 'cadastro'
WHERE setor_destino IN ('relacionamento', 'financeiro');

COMMENT ON FUNCTION public.atendimento_forcar_cadastro() IS 'Toda conversa da Fila de Atendimento é direcionada exclusivamente ao Cadastro; o setor original antigo é preservado apenas como histórico.';