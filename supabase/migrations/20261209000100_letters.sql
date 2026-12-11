-- =============================================================================
-- Africa Security : module Courriers (lettres)
-- Rédaction de courriers à en-tête, numérotés automatiquement, imprimés en PDF
-- avec un modèle unique. Destinataire choisi parmi les clients ou saisi
-- directement (coordonnées stockées sur le courrier, telles qu'imprimées).
-- Accès : administrateur et responsable opérationnel, comme les devis.
-- À exécuter après 20261207000600_quotes_custom.sql.
-- =============================================================================

create table public.letters (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  client_id uuid references public.clients (id) on delete set null,
  recipient_name text not null check (char_length(trim(recipient_name)) between 1 and 200),
  recipient_contact text check (recipient_contact is null or char_length(recipient_contact) <= 200),
  recipient_address text check (recipient_address is null or char_length(recipient_address) <= 500),
  letter_date date not null default public.today_local(),
  place text check (place is null or char_length(place) <= 100),
  subject text not null check (char_length(trim(subject)) between 1 and 300),
  salutation text check (salutation is null or char_length(salutation) <= 200),
  body text not null check (char_length(trim(body)) between 1 and 20000),
  closing text check (closing is null or char_length(closing) <= 1000),
  signatory_name text check (signatory_name is null or char_length(signatory_name) <= 200),
  signatory_title text check (signatory_title is null or char_length(signatory_title) <= 200),
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index letters_date_idx on public.letters (letter_date desc, reference desc);
create index letters_client_idx on public.letters (client_id, letter_date desc);

create trigger letters_updated_at before update on public.letters
  for each row execute function public.set_updated_at();

-- Numérotation COU-AAAA-0001, fixée à la création --------------------------------
create function public.letters_before_insert()
returns trigger language plpgsql
as $$
declare
  v_year text := to_char(now() at time zone public.app_timezone(), 'YYYY');
  v_next int;
begin
  perform pg_advisory_xact_lock(hashtext('letters_reference'));
  select coalesce(max(substring(reference from 10)::int), 0) + 1
    into v_next
    from public.letters
   where reference like 'COU-' || v_year || '-%';
  new.reference := 'COU-' || v_year || '-' || lpad(v_next::text, 4, '0');
  return new;
end;
$$;

create trigger letters_before_insert before insert on public.letters
  for each row execute function public.letters_before_insert();

create function public.letters_before_update()
returns trigger language plpgsql
as $$
begin
  new.reference := old.reference;
  new.created_by := old.created_by;
  new.created_at := old.created_at;
  return new;
end;
$$;

create trigger letters_before_update before update on public.letters
  for each row execute function public.letters_before_update();

-- Journal d'activité ------------------------------------------------------------
create trigger audit_letters after insert or update or delete on public.letters
  for each row execute function public.audit_row('reference', 'subject');

-- Droits et RLS -----------------------------------------------------------------
revoke all on public.letters from anon;
grant select, insert, update, delete on public.letters to authenticated;
grant all on public.letters to service_role;

alter table public.letters enable row level security;

create policy "letters: lecture" on public.letters
  for select to authenticated using ((select public.has_role('admin', 'operations')));
create policy "letters: création" on public.letters
  for insert to authenticated with check ((select public.has_role('admin', 'operations')));
create policy "letters: modification" on public.letters
  for update to authenticated
  using ((select public.has_role('admin', 'operations')))
  with check ((select public.has_role('admin', 'operations')));
create policy "letters: suppression" on public.letters
  for delete to authenticated using ((select public.has_role('admin', 'operations')));
