CREATE OR REPLACE FUNCTION public.robo_resolver_usuario(p_username text)
RETURNS TABLE(user_id uuid, username text, display_name text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.user_id, p.username, COALESCE(p.display_name, p.username, p.user_id::text)
  FROM public.profiles p
  WHERE lower(p.username) = lower(trim(p_username))
    AND (public.has_role(p.user_id, 'admin'::app_role) OR public.has_role(p.user_id, 'financeiro'::app_role))
  LIMIT 1
$$;
REVOKE ALL ON FUNCTION public.robo_resolver_usuario(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.robo_resolver_usuario(text) TO service_role;

CREATE OR REPLACE FUNCTION public.aplicar_iniciar_faturamento_grupo_com_usuario(p_mov_id uuid, p_usuario uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_user_nome text;
  v_mov record;
  v_grupo_id uuid;
  v_count int := 0;
  v_impactados uuid[];
  v_now timestamptz := now();
BEGIN
  IF p_usuario IS NULL OR NOT (public.has_role(p_usuario,'admin'::app_role) OR public.has_role(p_usuario,'financeiro'::app_role)) THEN
    RAISE EXCEPTION 'Usuário sem permissão para esta ação';
  END IF;
  SELECT fm.* INTO v_mov FROM public.financeiro_movimentacoes fm WHERE fm.id = p_mov_id FOR UPDATE;
  IF v_mov IS NULL THEN RAISE EXCEPTION 'Movimentação não encontrada'; END IF;
  IF v_mov.faturamento_iniciado_em IS NOT NULL THEN RETURN 0; END IF;
  SELECT COALESCE(display_name, username, 'Usuário') INTO v_user_nome FROM public.profiles WHERE user_id = p_usuario;
  IF v_user_nome IS NULL THEN RAISE EXCEPTION 'Usuário não encontrado'; END IF;
  SELECT grupo_id INTO v_grupo_id FROM public.grupos_financeiros_contratos WHERE empresa_id = v_mov.empresa_id AND ativo = true LIMIT 1;
  IF v_grupo_id IS NULL THEN
    UPDATE public.financeiro_movimentacoes
       SET faturamento_iniciado_por = p_usuario, faturamento_iniciado_por_nome = v_user_nome, faturamento_iniciado_em = v_now, updated_at = v_now
     WHERE id = p_mov_id AND faturamento_iniciado_em IS NULL;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    RETURN v_count;
  END IF;
  SELECT array_agg(empresa_id) INTO v_impactados FROM public.grupos_financeiros_contratos WHERE grupo_id = v_grupo_id AND ativo = true;
  INSERT INTO public.financeiro_movimentacoes (empresa_id, mes_referencia, periodo, dentro_prazo)
  SELECT gfc.empresa_id, v_mov.mes_referencia, v_mov.periodo, true
    FROM public.grupos_financeiros_contratos gfc
   WHERE gfc.grupo_id = v_grupo_id AND gfc.ativo = true
     AND NOT EXISTS (SELECT 1 FROM public.financeiro_movimentacoes fm2 WHERE fm2.empresa_id = gfc.empresa_id AND fm2.mes_referencia = v_mov.mes_referencia AND fm2.periodo = v_mov.periodo);
  UPDATE public.financeiro_movimentacoes fm
     SET faturamento_iniciado_por = p_usuario, faturamento_iniciado_por_nome = v_user_nome,
         faturamento_iniciado_em = COALESCE(fm.faturamento_iniciado_em, v_now), updated_at = v_now
   WHERE fm.mes_referencia = v_mov.mes_referencia AND fm.periodo = v_mov.periodo
     AND fm.empresa_id = ANY(v_impactados) AND fm.faturamento_iniciado_em IS NULL;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  INSERT INTO public.grupos_financeiros_auditoria (grupo_id, acao, descricao, contrato_origem_id, contratos_impactados, usuario_id, usuario_nome, dados_novos)
  VALUES (v_grupo_id, 'iniciar_faturamento_grupo', 'Faturamento iniciado para o grupo', v_mov.empresa_id, v_impactados, p_usuario, v_user_nome,
     jsonb_build_object('mes_referencia', v_mov.mes_referencia, 'periodo', v_mov.periodo));
  RETURN v_count;
END
$function$;
REVOKE ALL ON FUNCTION public.aplicar_iniciar_faturamento_grupo_com_usuario(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.aplicar_iniciar_faturamento_grupo_com_usuario(uuid, uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.gravar_relatorio_cliente(p_fonte uuid, p_path text, p_nome text, p_tamanho bigint, p_hash text, p_usuario uuid DEFAULT NULL::uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE fonte public.anexos_financeiro; mov public.financeiro_movimentacoes; anterior public.anexos_financeiro; resultado uuid; autor text;
BEGIN
  SELECT * INTO fonte FROM public.anexos_financeiro WHERE id=p_fonte;
  IF NOT FOUND OR fonte.relatorio_fonte_id IS NOT NULL OR lower(fonte.nome_arquivo) NOT LIKE '%.xlsx' THEN RAISE EXCEPTION 'Anexo original inválido'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('nfse_mov:' || fonte.financeiro_movimentacao_id::text,0));
  SELECT * INTO fonte FROM public.anexos_financeiro WHERE id=p_fonte FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Anexo original removido'; END IF;
  SELECT * INTO mov FROM public.financeiro_movimentacoes WHERE id=fonte.financeiro_movimentacao_id;
  IF NOT EXISTS (SELECT 1 FROM public.empresas WHERE id=mov.empresa_id AND tipo_financeiro='NÃO-PRORATA') THEN RAISE EXCEPTION 'Contrato não é NÃO-PRORATA'; END IF;
  IF p_usuario IS NOT NULL AND NOT (public.has_role(p_usuario,'admin') OR public.has_role(p_usuario,'financeiro')) THEN RAISE EXCEPTION 'Sem permissão para gerar relatório'; END IF;
  IF p_path NOT LIKE mov.empresa_id::text || '/' || mov.id::text || '/%' OR p_tamanho <= 0 OR p_tamanho > 20971520 OR p_hash !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'Arquivo gerado inválido'; END IF;
  SELECT * INTO anterior FROM public.anexos_financeiro WHERE relatorio_fonte_id=p_fonte;
  SELECT display_name INTO autor FROM public.profiles WHERE user_id=p_usuario;
  INSERT INTO public.anexos_financeiro(financeiro_movimentacao_id,nome_arquivo,storage_path,mime_type,tamanho_bytes,uploaded_by,origem,grupo_id,compartilhado_grupo,contrato_origem_id,bucket,relatorio_fonte_id,gerado_em,gerado_por_nome,conteudo_sha256)
  VALUES(mov.id,p_nome,p_path,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',p_tamanho,p_usuario,'Relatório do cliente (gerado)',fonte.grupo_id,fonte.compartilhado_grupo,fonte.contrato_origem_id,'anexos-financeiro',p_fonte,now(),COALESCE(autor,'Usuário autorizado'),p_hash)
  ON CONFLICT(relatorio_fonte_id) WHERE relatorio_fonte_id IS NOT NULL DO UPDATE SET nome_arquivo=EXCLUDED.nome_arquivo,storage_path=EXCLUDED.storage_path,tamanho_bytes=EXCLUDED.tamanho_bytes,uploaded_by=EXCLUDED.uploaded_by,gerado_em=EXCLUDED.gerado_em,gerado_por_nome=EXCLUDED.gerado_por_nome,conteudo_sha256=EXCLUDED.conteudo_sha256,grupo_id=EXCLUDED.grupo_id,compartilhado_grupo=EXCLUDED.compartilhado_grupo,contrato_origem_id=EXCLUDED.contrato_origem_id
  RETURNING id INTO resultado;
  IF anterior.id IS NOT NULL THEN
    UPDATE public.financeiro_arquivos SET status='removido',updated_at=now() WHERE storage_path=anterior.storage_path AND status='ativo';
  END IF;
  RETURN jsonb_build_object('relatorio_id',resultado,'storage_anterior',anterior.storage_path);
END $function$;
REVOKE ALL ON FUNCTION public.gravar_relatorio_cliente(uuid,text,text,bigint,text,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gravar_relatorio_cliente(uuid,text,text,bigint,text,uuid) TO service_role;

WITH u AS (
  SELECT p.user_id, COALESCE(p.display_name, p.username) AS nome
  FROM public.profiles p WHERE lower(p.username)=lower('j.victor') LIMIT 1
)
UPDATE public.financeiro_arquivos f
SET uploaded_by=u.user_id, uploaded_by_nome=u.nome
FROM u
WHERE f.anexo_financeiro_id IN (
  SELECT a.id FROM public.anexos_financeiro a
  WHERE a.origem='Robô de faturamento' OR a.gerado_por_nome='Robô de faturamento'
);

WITH u AS (SELECT p.user_id FROM public.profiles p WHERE lower(p.username)=lower('j.victor') LIMIT 1)
UPDATE public.anexos_financeiro a
SET origem='normal', uploaded_by=u.user_id
FROM u WHERE a.origem='Robô de faturamento';

WITH u AS (
  SELECT p.user_id, COALESCE(p.display_name, p.username) AS nome
  FROM public.profiles p WHERE lower(p.username)=lower('j.victor') LIMIT 1
)
UPDATE public.anexos_financeiro a
SET uploaded_by=u.user_id, gerado_por_nome=u.nome
FROM u WHERE a.gerado_por_nome='Robô de faturamento';