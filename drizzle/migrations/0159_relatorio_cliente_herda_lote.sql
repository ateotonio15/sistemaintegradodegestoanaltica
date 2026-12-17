CREATE OR REPLACE FUNCTION public.gravar_relatorio_cliente(p_fonte uuid, p_path text, p_nome text, p_tamanho bigint, p_hash text, p_usuario uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE fonte public.anexos_financeiro; mov public.financeiro_movimentacoes; anterior public.anexos_financeiro; resultado uuid; autor text;
BEGIN
  SELECT * INTO fonte FROM public.anexos_financeiro WHERE id=p_fonte;
  IF NOT FOUND OR fonte.relatorio_fonte_id IS NOT NULL OR lower(fonte.nome_arquivo) NOT LIKE '%.xlsx' THEN RAISE EXCEPTION 'Anexo original inválido'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('nfse_mov:' || fonte.financeiro_movimentacao_id::text,0));
  SELECT * INTO fonte FROM public.anexos_financeiro WHERE id=p_fonte FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Anexo original removido'; END IF;
  SELECT * INTO mov FROM public.financeiro_movimentacoes WHERE id=fonte.financeiro_movimentacao_id;
  IF NOT EXISTS (SELECT 1 FROM public.empresas WHERE id=mov.empresa_id AND tipo_financeiro IN ('NÃO-PRORATA','INCLUSÃO','INCLUSÃO/EXCLUSÃO','TAXA ADESÃO')) THEN RAISE EXCEPTION 'Tipo de cobrança do contrato não permite gerar o relatório'; END IF;
  IF p_usuario IS NOT NULL AND NOT (public.has_role(p_usuario,'admin') OR public.has_role(p_usuario,'financeiro')) THEN RAISE EXCEPTION 'Sem permissão para gerar relatório'; END IF;
  IF p_path NOT LIKE mov.empresa_id::text || '/' || mov.id::text || '/%' OR p_tamanho <= 0 OR p_tamanho > 20971520 OR p_hash !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'Arquivo gerado inválido'; END IF;
  SELECT * INTO anterior FROM public.anexos_financeiro WHERE relatorio_fonte_id=p_fonte;
  SELECT display_name INTO autor FROM public.profiles WHERE user_id=p_usuario;
  -- O relatório herda lote e competência de cobrança do original, para o lote continuar identificável sem o Excel original.
  INSERT INTO public.anexos_financeiro(financeiro_movimentacao_id,nome_arquivo,storage_path,mime_type,tamanho_bytes,uploaded_by,origem,grupo_id,compartilhado_grupo,contrato_origem_id,bucket,relatorio_fonte_id,gerado_em,gerado_por_nome,conteudo_sha256,lote,competencia_cobranca)
  VALUES(mov.id,p_nome,p_path,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',p_tamanho,p_usuario,'Relatório do cliente (gerado)',fonte.grupo_id,fonte.compartilhado_grupo,fonte.contrato_origem_id,'anexos-financeiro',p_fonte,now(),COALESCE(autor,'Usuário autorizado'),p_hash,fonte.lote,fonte.competencia_cobranca)
  ON CONFLICT(relatorio_fonte_id) WHERE relatorio_fonte_id IS NOT NULL DO UPDATE SET nome_arquivo=EXCLUDED.nome_arquivo,storage_path=EXCLUDED.storage_path,tamanho_bytes=EXCLUDED.tamanho_bytes,uploaded_by=EXCLUDED.uploaded_by,gerado_em=EXCLUDED.gerado_em,gerado_por_nome=EXCLUDED.gerado_por_nome,conteudo_sha256=EXCLUDED.conteudo_sha256,grupo_id=EXCLUDED.grupo_id,compartilhado_grupo=EXCLUDED.compartilhado_grupo,contrato_origem_id=EXCLUDED.contrato_origem_id,lote=EXCLUDED.lote,competencia_cobranca=EXCLUDED.competencia_cobranca
  RETURNING id INTO resultado;
  IF anterior.id IS NOT NULL THEN
    UPDATE public.financeiro_arquivos SET status='removido',updated_at=now() WHERE storage_path=anterior.storage_path AND status='ativo';
  END IF;
  RETURN jsonb_build_object('relatorio_id',resultado,'storage_anterior',anterior.storage_path);
END $function$;