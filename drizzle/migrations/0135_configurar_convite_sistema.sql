CREATE TABLE public.config_convite (
 id boolean PRIMARY KEY DEFAULT true CHECK (id),
 ativo boolean NOT NULL DEFAULT true,
 titulo text NOT NULL CHECK (length(titulo) BETWEEN 1 AND 160),
 mensagem text NOT NULL DEFAULT '' CHECK (length(mensagem) <= 500),
 inicio date NOT NULL,
 fim date NOT NULL CHECK (fim >= inicio),
 perfis public.app_role[] NOT NULL DEFAULT ARRAY[]::public.app_role[],
 avatar text NOT NULL DEFAULT 'elfo' CHECK (avatar IN ('elfo','megafone','imagem')),
 imagem_path text CHECK (imagem_path IS NULL OR imagem_path ~ '^convite/[a-zA-Z0-9._-]+$'),
 avatar_path text CHECK (avatar_path IS NULL OR avatar_path ~ '^avatar/[a-zA-Z0-9._-]+$'),
 atualizado_em timestamptz NOT NULL DEFAULT now(),
 CHECK (avatar <> 'imagem' OR avatar_path IS NOT NULL)
);
GRANT SELECT, UPDATE ON public.config_convite TO authenticated;
GRANT ALL ON public.config_convite TO service_role;
ALTER TABLE public.config_convite ENABLE ROW LEVEL SECURITY;
CREATE POLICY convite_admin_leitura ON public.config_convite FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY convite_publico_alvo ON public.config_convite FOR SELECT TO authenticated USING (ativo AND (now() AT TIME ZONE 'America/Manaus')::date BETWEEN inicio AND fim AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id=auth.uid() AND r.role=ANY(perfis)));
CREATE POLICY convite_admin_edicao ON public.config_convite FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
INSERT INTO public.config_convite (titulo,mensagem,inicio,fim,perfis) VALUES ('Confraternização de Final de Ano','Dia 7 tem encontro marcado no Cantare Karaokê!','2026-12-01','2026-12-07',ARRAY['executivo','executivo_externo','comum']::public.app_role[]);
CREATE POLICY convite_imagem_admin_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='convites' AND public.has_role(auth.uid(),'admin'));
CREATE POLICY convite_imagem_leitura ON storage.objects FOR SELECT TO authenticated USING (bucket_id='convites' AND (public.has_role(auth.uid(),'admin') OR EXISTS (SELECT 1 FROM public.config_convite c WHERE c.ativo AND (now() AT TIME ZONE 'America/Manaus')::date BETWEEN c.inicio AND c.fim AND (name=c.imagem_path OR name=c.avatar_path) AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id=auth.uid() AND r.role=ANY(c.perfis)))));