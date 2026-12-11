ALTER TABLE public.cobrancas_retroativas ADD COLUMN IF NOT EXISTS lote text, ADD COLUMN IF NOT EXISTS seq_mensalidade text;
CREATE OR REPLACE FUNCTION public.confirmar_retroativa_com_usuario(p_id uuid,p_usuario uuid,p_lote text,p_seq_mensalidade text,p_valor_centavos bigint)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.cobrancas_retroativas;
BEGIN
 IF p_usuario IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles p JOIN public.user_roles r ON r.user_id=p.user_id WHERE p.user_id=p_usuario AND r.role IN ('admin','financeiro')) THEN RAISE EXCEPTION 'Usuário sem permissão'; END IF;
 IF p_lote IS NULL OR length(btrim(p_lote)) NOT BETWEEN 1 AND 100 OR p_seq_mensalidade IS NULL OR length(btrim(p_seq_mensalidade)) NOT BETWEEN 1 AND 100 OR p_valor_centavos IS NULL THEN RAISE EXCEPTION 'Parâmetros inválidos'; END IF;
 SELECT * INTO c FROM public.cobrancas_retroativas WHERE id=p_id FOR UPDATE;
 IF c.id IS NULL THEN RETURN jsonb_build_object('code','RETROATIVA_NAO_ENCONTRADA'); END IF;
 IF c.confirmado THEN RETURN jsonb_build_object('retroativa_id',c.id,'ja_cobrada',true,'lote',c.lote,'seq_mensalidade',c.seq_mensalidade); END IF;
 IF c.valor_centavos IS DISTINCT FROM p_valor_centavos THEN RETURN jsonb_build_object('code','VALOR_DIVERGENTE','valor_retroativa_centavos',c.valor_centavos,'valor_informado_centavos',p_valor_centavos); END IF;
 UPDATE public.cobrancas_retroativas SET confirmado=true,confirmado_em=now(),confirmado_por=p_usuario,confirmado_origem='manual',lote=p_lote,seq_mensalidade=p_seq_mensalidade WHERE id=c.id;
 RETURN jsonb_build_object('retroativa_id',c.id,'ja_cobrada',false,'lote',p_lote,'seq_mensalidade',p_seq_mensalidade);
END $$;
REVOKE ALL ON FUNCTION public.confirmar_retroativa_com_usuario(uuid,uuid,text,text,bigint) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.confirmar_retroativa_com_usuario(uuid,uuid,text,text,bigint) TO service_role;