CREATE INDEX IF NOT EXISTS email_rastreamentos_envio_id_idx ON public.email_rastreamentos (envio_id);
CREATE OR REPLACE FUNCTION public.consultar_boas_festas(p_ano integer, p_busca text DEFAULT '', p_situacao text DEFAULT 'todos', p_abertura text DEFAULT 'todos', p_pagina integer DEFAULT 1)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = public AS $$
DECLARE resultado jsonb;
BEGIN
IF NOT ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_role((select auth.uid()), 'comum'))) THEN RAISE EXCEPTION 'Sem permissão' USING ERRCODE='42501'; END IF;
IF p_ano NOT BETWEEN 2000 AND 2100 OR p_pagina < 1 OR p_pagina > 100000 THEN RAISE EXCEPTION 'Consulta inválida'; END IF;
WITH candidatas AS (
 SELECT e.id, e.codigo_contrato, e.nome FROM empresas e WHERE (e.status_empresa <> 'Inativa' AND EXISTS (SELECT 1 FROM movimentacoes m WHERE m.empresa_id=e.id AND m.mes_referencia=p_ano::text || '-12')) OR EXISTS (SELECT 1 FROM boas_festas_envios b WHERE b.empresa_id=e.id AND b.ano=p_ano)
), base AS (
 SELECT e.id, e.codigo_contrato AS contrato, e.nome AS empresa, b.enviado_em, coalesce(b.destinatarios, r.destinatarios) AS destinatarios, coalesce(b.cc,r.cc) AS cc,
 CASE WHEN b.status='enviado' THEN 'enviado' WHEN b.id IS NOT NULL THEN 'enviando' WHEN r.destinatarios IS NULL THEN 'sem_email' ELSE 'pendente' END AS situacao,
 CASE WHEN b.status IS DISTINCT FROM 'enviado' THEN 'nao_enviado' WHEN t.id IS NULL THEN 'sem_rastreamento' WHEN t.suspeito THEN 'suspeita' WHEN t.aberto_em IS NOT NULL THEN 'registrada' ELSE 'sem_registro' END AS abertura,
 t.aberto_em, t.aberto_vezes
 FROM candidatas e LEFT JOIN boas_festas_envios b ON b.empresa_id=e.id AND b.ano=p_ano
 LEFT JOIN LATERAL (
 SELECT rr.destinatarios, rr.cc FROM (
 SELECT mr.movimentacao_id,mr.destinatarios,mr.cc,mr.atualizado_em,m.mes_referencia,mr.id FROM movimentacao_relatorios mr JOIN movimentacoes m ON m.id=mr.movimentacao_id WHERE m.empresa_id=e.id AND mr.destinatarios IS NOT NULL ORDER BY mr.atualizado_em DESC,mr.id LIMIT 20
 ) rr WHERE EXISTS (SELECT 1 FROM regexp_split_to_table(rr.destinatarios,'[,;\s]+') email WHERE email ~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$') ORDER BY (rr.mes_referencia=p_ano::text || '-12') DESC,rr.atualizado_em DESC,rr.id LIMIT 1
 ) r ON true
 LEFT JOIN LATERAL (SELECT tr.id,tr.aberto_em,tr.aberto_vezes,tr.suspeito FROM email_rastreamentos tr WHERE tr.envio_id=b.id ORDER BY tr.criado_em DESC,tr.id LIMIT 1) t ON true
), filtrada AS (
 SELECT * FROM base WHERE (coalesce(p_busca,'')='' OR empresa ILIKE '%'||p_busca||'%' OR contrato::text ILIKE '%'||p_busca||'%') AND (p_situacao='todos' OR situacao=p_situacao) AND (p_abertura='todos' OR abertura=p_abertura)
), pagina AS (SELECT * FROM filtrada ORDER BY empresa,id LIMIT 30 OFFSET (p_pagina-1)*30)
SELECT jsonb_build_object('resumo', (SELECT jsonb_build_object('total',count(*),'enviados',count(*) FILTER (WHERE situacao='enviado'),'nao_enviados',count(*) FILTER (WHERE situacao<>'enviado'),'sem_email',count(*) FILTER (WHERE situacao='sem_email'),'aberturas',count(*) FILTER (WHERE abertura='registrada'),'sem_rastreamento',count(*) FILTER (WHERE abertura='sem_rastreamento')) FROM base), 'total_filtrado',(SELECT count(*) FROM filtrada),'itens',coalesce((SELECT jsonb_agg(to_jsonb(pagina) ORDER BY empresa,id) FROM pagina),'[]'::jsonb)) INTO resultado;
RETURN resultado;
END; $$;
REVOKE ALL ON FUNCTION public.consultar_boas_festas(integer,text,text,text,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consultar_boas_festas(integer,text,text,text,integer) TO authenticated;