-- O Executivo consulta a tela "Aceso Portal Empresa", mas não altera nada.
-- As escritas voltam a ser somente de Admin, Cadastro e Administradoras.

drop policy if exists "Cadastro e admin incluem acessos do portal" on public.portal_acessos;
create policy "Cadastro e admin incluem acessos do portal"
on public.portal_acessos for insert to authenticated
with check (
  has_role(auth.uid(), 'admin'::app_role)
  or has_role(auth.uid(), 'comum'::app_role)
  or has_role(auth.uid(), 'administradoras'::app_role)
);

drop policy if exists "Cadastro e admin alteram acessos do portal" on public.portal_acessos;
create policy "Cadastro e admin alteram acessos do portal"
on public.portal_acessos for update to authenticated
using (
  has_role(auth.uid(), 'admin'::app_role)
  or has_role(auth.uid(), 'comum'::app_role)
  or has_role(auth.uid(), 'administradoras'::app_role)
)
with check (
  has_role(auth.uid(), 'admin'::app_role)
  or has_role(auth.uid(), 'comum'::app_role)
  or has_role(auth.uid(), 'administradoras'::app_role)
);

drop policy if exists "Cadastro e admin excluem acessos do portal" on public.portal_acessos;
create policy "Cadastro e admin excluem acessos do portal"
on public.portal_acessos for delete to authenticated
using (
  has_role(auth.uid(), 'admin'::app_role)
  or has_role(auth.uid(), 'comum'::app_role)
  or has_role(auth.uid(), 'administradoras'::app_role)
);

drop policy if exists "portal_email_anexos_insert" on storage.objects;
create policy "portal_email_anexos_insert"
on storage.objects for insert to authenticated
with check (bucket_id = 'portal-email-anexos' and (
  has_role(auth.uid(), 'admin'::app_role)
  or has_role(auth.uid(), 'comum'::app_role)
  or has_role(auth.uid(), 'administradoras'::app_role)
));

drop policy if exists "portal_email_anexos_delete" on storage.objects;
create policy "portal_email_anexos_delete"
on storage.objects for delete to authenticated
using (bucket_id = 'portal-email-anexos' and (
  has_role(auth.uid(), 'admin'::app_role)
  or has_role(auth.uid(), 'comum'::app_role)
  or has_role(auth.uid(), 'administradoras'::app_role)
));