-- =============================================================================
-- ASN Admin : buckets et politiques Supabase Storage
-- Tous privés sauf « branding » (logo affiché sur la page de connexion).
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('branding', 'branding', true, 2097152,
    array['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp']),
  ('employee-photos', 'employee-photos', false, 2097152,
    array['image/png', 'image/jpeg', 'image/webp']),
  ('employee-documents', 'employee-documents', false, 10485760,
    array['application/pdf', 'image/png', 'image/jpeg', 'image/webp']),
  ('control-report-photos', 'control-report-photos', false, 5242880,
    array['image/png', 'image/jpeg', 'image/webp']),
  ('incident-photos', 'incident-photos', false, 5242880,
    array['image/png', 'image/jpeg', 'image/webp']);

-- Logo ---------------------------------------------------------------------------
create policy "branding: lecture publique" on storage.objects
  for select to anon, authenticated using (bucket_id = 'branding');
create policy "branding: écriture admin" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'branding' and (select public.has_role('admin')));
create policy "branding: modification admin" on storage.objects
  for update to authenticated
  using (bucket_id = 'branding' and (select public.has_role('admin')));
create policy "branding: suppression admin" on storage.objects
  for delete to authenticated
  using (bucket_id = 'branding' and (select public.has_role('admin')));

-- Photos des employés : lecture par tous les rôles, écriture admin et RH -----------
create policy "employee-photos: lecture" on storage.objects
  for select to authenticated
  using (bucket_id = 'employee-photos' and (select public.has_role('admin', 'operations', 'rh')));
create policy "employee-photos: écriture" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'employee-photos' and (select public.has_role('admin', 'rh')));
create policy "employee-photos: modification" on storage.objects
  for update to authenticated
  using (bucket_id = 'employee-photos' and (select public.has_role('admin', 'rh')));
create policy "employee-photos: suppression" on storage.objects
  for delete to authenticated
  using (bucket_id = 'employee-photos' and (select public.has_role('admin', 'rh')));

-- Documents RH : admin et RH uniquement ---------------------------------------------
create policy "employee-documents: admin rh" on storage.objects
  for all to authenticated
  using (bucket_id = 'employee-documents' and (select public.has_role('admin', 'rh')))
  with check (bucket_id = 'employee-documents' and (select public.has_role('admin', 'rh')));

-- Photos des rapports et des incidents : admin et responsable opérationnel ---------
create policy "control-report-photos: admin operations" on storage.objects
  for all to authenticated
  using (bucket_id = 'control-report-photos' and (select public.has_role('admin', 'operations')))
  with check (bucket_id = 'control-report-photos' and (select public.has_role('admin', 'operations')));

create policy "incident-photos: admin operations" on storage.objects
  for all to authenticated
  using (bucket_id = 'incident-photos' and (select public.has_role('admin', 'operations')))
  with check (bucket_id = 'incident-photos' and (select public.has_role('admin', 'operations')));
