-- Libera a tela "Aceso Portal Empresa" para o perfil Executivo.
-- O Executivo passa a consultar, cadastrar, alterar, excluir e enviar os acessos do Portal,
-- exatamente como o Cadastro. Nenhuma outra regra de fechamento ou faturamento muda.

-- 1. Acessos do Portal (usuário, senha inicial, e-mail de destino e cópia)
drop policy if exists "Cadastro e admin leem acessos do portal" on public.portal_acessos;
create policy "Cadastro e admin leem acessos do portal"
on public.portal_acessos for select to authenticated
using (
  has_role(auth.uid(), 'admin'::app_role)
  or has_role(auth.uid(), 'comum'::app_role)
  or has_role(auth.uid(), 'administradoras'::app_role)
  or has_role(auth.uid(), 'executivo'::app_role)
);

drop policy if exists "Cadastro e admin incluem acessos do portal" on public.portal_acessos;
create policy "Cadastro e admin incluem acessos do portal"
on public.portal_acessos for insert to authenticated
with check (
  has_role(auth.uid(), 'admin'::app_role)
  or has_role(auth.uid(), 'comum'::app_role)
  or has_role(auth.uid(), 'administradoras'::app_role)
  or has_role(auth.uid(), 'executivo'::app_role)
);

drop policy if exists "Cadastro e admin alteram acessos do portal" on public.portal_acessos;
create policy "Cadastro e admin alteram acessos do portal"
on public.portal_acessos for update to authenticated
using (
  has_role(auth.uid(), 'admin'::app_role)
  or has_role(auth.uid(), 'comum'::app_role)
  or has_role(auth.uid(), 'administradoras'::app_role)
  or has_role(auth.uid(), 'executivo'::app_role)
)
with check (
  has_role(auth.uid(), 'admin'::app_role)
  or has_role(auth.uid(), 'comum'::app_role)
  or has_role(auth.uid(), 'administradoras'::app_role)
  or has_role(auth.uid(), 'executivo'::app_role)
);

drop policy if exists "Cadastro e admin excluem acessos do portal" on public.portal_acessos;
create policy "Cadastro e admin excluem acessos do portal"
on public.portal_acessos for delete to authenticated
using (
  has_role(auth.uid(), 'admin'::app_role)
  or has_role(auth.uid(), 'comum'::app_role)
  or has_role(auth.uid(), 'administradoras'::app_role)
  or has_role(auth.uid(), 'executivo'::app_role)
);

-- 2. Anexos compartilhados do e-mail do Portal e manual do Portal
drop policy if exists "portal_email_anexos_select" on storage.objects;
create policy "portal_email_anexos_select"
on storage.objects for select to authenticated
using (bucket_id = 'portal-email-anexos' and (
  has_role(auth.uid(), 'admin'::app_role)
  or has_role(auth.uid(), 'comum'::app_role)
  or has_role(auth.uid(), 'administradoras'::app_role)
  or has_role(auth.uid(), 'executivo'::app_role)
));

drop policy if exists "portal_email_anexos_insert" on storage.objects;
create policy "portal_email_anexos_insert"
on storage.objects for insert to authenticated
with check (bucket_id = 'portal-email-anexos' and (
  has_role(auth.uid(), 'admin'::app_role)
  or has_role(auth.uid(), 'comum'::app_role)
  or has_role(auth.uid(), 'administradoras'::app_role)
  or has_role(auth.uid(), 'executivo'::app_role)
));

drop policy if exists "portal_email_anexos_delete" on storage.objects;
create policy "portal_email_anexos_delete"
on storage.objects for delete to authenticated
using (bucket_id = 'portal-email-anexos' and (
  has_role(auth.uid(), 'admin'::app_role)
  or has_role(auth.uid(), 'comum'::app_role)
  or has_role(auth.uid(), 'administradoras'::app_role)
  or has_role(auth.uid(), 'executivo'::app_role)
));

drop policy if exists "portal_manual_select" on storage.objects;
create policy "portal_manual_select"
on storage.objects for select to authenticated
using (bucket_id = 'manual-portal' and (
  has_role(auth.uid(), 'admin'::app_role)
  or has_role(auth.uid(), 'comum'::app_role)
  or has_role(auth.uid(), 'administradoras'::app_role)
  or has_role(auth.uid(), 'executivo'::app_role)
));

-- 3. Texto do e-mail: o Executivo lê somente o modelo do cenário do Portal,
--    para ver na tela exatamente o texto que o Cadastro vê.
drop policy if exists "Executivo le modelo de acesso do Portal" on public.email_modelos;
create policy "Executivo le modelo de acesso do Portal"
on public.email_modelos for select to authenticated
using (cenario = 'acesso_portal' and has_role(auth.uid(), 'executivo'::app_role));