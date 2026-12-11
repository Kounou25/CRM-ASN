-- =============================================================================
-- Africa Security : module Devis (sans facturation)
-- Montants en francs CFA (XOF), sans décimales. Totaux calculés par la base.
-- Accès : administrateur et responsable opérationnel uniquement.
-- =============================================================================

create type public.quote_status as enum ('brouillon', 'envoye', 'accepte', 'refuse', 'expire');
create type public.quote_unit as enum ('mois', 'jour', 'heure', 'forfait');

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  client_id uuid not null references public.clients (id) on delete restrict,
  site_id uuid references public.sites (id) on delete set null,
  title text not null check (char_length(trim(title)) between 1 and 200),
  issue_date date not null default public.today_local(),
  valid_until date not null,
  status public.quote_status not null default 'brouillon',
  vat_enabled boolean not null default false,
  vat_rate numeric(5, 2) not null default 19 check (vat_rate between 0 and 100),
  subtotal bigint not null default 0,
  vat_amount bigint not null default 0,
  total bigint not null default 0,
  notes text,
  terms text,
  sent_at timestamptz,
  decided_at timestamptz,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (valid_until >= issue_date)
);

create index quotes_client_idx on public.quotes (client_id, issue_date desc);
create index quotes_status_idx on public.quotes (status, issue_date desc);

create table public.quote_lines (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes (id) on delete cascade,
  position smallint not null,
  description text not null check (char_length(trim(description)) between 1 and 500),
  agent_count integer not null check (agent_count between 1 and 10000),
  duration numeric(10, 2) not null check (duration > 0),
  unit public.quote_unit not null default 'mois',
  unit_price bigint not null check (unit_price between 0 and 100000000000),
  line_total bigint generated always as (round(agent_count * duration * unit_price)::bigint) stored
);

create index quote_lines_quote_idx on public.quote_lines (quote_id, position);

create trigger quotes_updated_at before update on public.quotes
  for each row execute function public.set_updated_at();

-- Numérotation DEV-AAAA-0001, contrôle du site et calcul de la TVA ---------------
create function public.quotes_before_insert()
returns trigger language plpgsql
as $$
declare
  v_year text := to_char(now() at time zone public.app_timezone(), 'YYYY');
  v_next int;
begin
  perform pg_advisory_xact_lock(hashtext('quotes_reference'));
  select coalesce(max(substring(reference from 10)::int), 0) + 1
    into v_next
    from public.quotes
   where reference like 'DEV-' || v_year || '-%';
  new.reference := 'DEV-' || v_year || '-' || lpad(v_next::text, 4, '0');
  new.status := 'brouillon';
  new.subtotal := 0;
  new.vat_amount := 0;
  new.total := 0;

  if new.site_id is not null and not exists (
    select 1 from public.sites where id = new.site_id and client_id = new.client_id
  ) then
    raise exception 'Le site choisi n''appartient pas à ce client.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger quotes_before_insert before insert on public.quotes
  for each row execute function public.quotes_before_insert();

create function public.quotes_before_update()
returns trigger language plpgsql
as $$
begin
  new.reference := old.reference;
  new.created_by := old.created_by;

  -- Le contenu d'un devis n'est modifiable qu'en brouillon.
  if old.status <> 'brouillon' and (
       new.client_id is distinct from old.client_id or
       new.site_id is distinct from old.site_id or
       new.title is distinct from old.title or
       new.issue_date is distinct from old.issue_date or
       new.valid_until is distinct from old.valid_until or
       new.vat_enabled is distinct from old.vat_enabled or
       new.vat_rate is distinct from old.vat_rate or
       new.notes is distinct from old.notes or
       new.terms is distinct from old.terms
     ) then
    raise exception 'Seul un devis en brouillon peut être modifié.' using errcode = 'P0001';
  end if;

  if new.site_id is not null and new.site_id is distinct from old.site_id and not exists (
    select 1 from public.sites where id = new.site_id and client_id = new.client_id
  ) then
    raise exception 'Le site choisi n''appartient pas à ce client.' using errcode = 'P0001';
  end if;

  if new.status <> old.status then
    if not (
      (old.status = 'brouillon' and new.status = 'envoye') or
      (old.status = 'envoye'    and new.status in ('accepte', 'refuse', 'expire', 'brouillon')) or
      (old.status = 'expire'    and new.status = 'brouillon')
    ) then
      raise exception 'Changement de statut non autorisé.' using errcode = 'P0001';
    end if;
    if new.status = 'envoye' then
      if not exists (select 1 from public.quote_lines where quote_id = new.id) then
        raise exception 'Ajoutez au moins une ligne avant d''envoyer le devis.' using errcode = 'P0001';
      end if;
      new.sent_at := now();
    end if;
    if new.status in ('accepte', 'refuse', 'expire') then new.decided_at := now(); end if;
    if new.status = 'brouillon' then
      new.sent_at := null;
      new.decided_at := null;
    end if;
  end if;

  new.vat_amount := case when new.vat_enabled then round(new.subtotal * new.vat_rate / 100)::bigint else 0 end;
  new.total := new.subtotal + new.vat_amount;
  return new;
end;
$$;

create trigger quotes_before_update before update on public.quotes
  for each row execute function public.quotes_before_update();

create function public.quotes_before_delete()
returns trigger language plpgsql
as $$
begin
  if old.status <> 'brouillon' then
    raise exception 'Seul un devis en brouillon peut être supprimé.' using errcode = 'P0001';
  end if;
  return old;
end;
$$;

create trigger quotes_before_delete before delete on public.quotes
  for each row execute function public.quotes_before_delete();

-- Lignes : modifiables uniquement en brouillon ; le sous-total suit les lignes ---
create function public.quote_lines_guard()
returns trigger language plpgsql
as $$
declare
  v_status public.quote_status;
begin
  select status into v_status from public.quotes
   where id = coalesce(new.quote_id, old.quote_id);
  -- Devis introuvable : suppression en cascade du devis lui-même.
  if found and v_status <> 'brouillon' then
    raise exception 'Seul un devis en brouillon peut être modifié.' using errcode = 'P0001';
  end if;
  return coalesce(new, old);
end;
$$;

create trigger quote_lines_guard before insert or update or delete on public.quote_lines
  for each row execute function public.quote_lines_guard();

create function public.quote_lines_totals()
returns trigger language plpgsql
as $$
begin
  update public.quotes q
     set subtotal = coalesce((select sum(line_total) from public.quote_lines where quote_id = q.id), 0)
   where q.id = coalesce(new.quote_id, old.quote_id);
  return null;
end;
$$;

create trigger quote_lines_totals after insert or update or delete on public.quote_lines
  for each row execute function public.quote_lines_totals();

-- Enregistrement d'un devis et de ses lignes en une seule transaction -----------
-- p_quote : { client_id, site_id, title, issue_date, valid_until, vat_enabled, notes, terms }
-- p_lines : [{ description, agent_count, duration, unit, unit_price }]
create function public.save_quote(p_id uuid, p_quote jsonb, p_lines jsonb)
returns uuid
language plpgsql security invoker
as $$
declare
  v_id uuid := p_id;
begin
  if jsonb_array_length(coalesce(p_lines, '[]'::jsonb)) = 0 then
    raise exception 'Ajoutez au moins une ligne au devis.' using errcode = 'P0001';
  end if;

  if v_id is null then
    insert into public.quotes (client_id, site_id, title, issue_date, valid_until, vat_enabled, notes, terms)
    values (
      (p_quote ->> 'client_id')::uuid,
      nullif(p_quote ->> 'site_id', '')::uuid,
      p_quote ->> 'title',
      (p_quote ->> 'issue_date')::date,
      (p_quote ->> 'valid_until')::date,
      coalesce((p_quote ->> 'vat_enabled')::boolean, false),
      nullif(p_quote ->> 'notes', ''),
      nullif(p_quote ->> 'terms', '')
    )
    returning id into v_id;
  else
    update public.quotes set
      client_id = (p_quote ->> 'client_id')::uuid,
      site_id = nullif(p_quote ->> 'site_id', '')::uuid,
      title = p_quote ->> 'title',
      issue_date = (p_quote ->> 'issue_date')::date,
      valid_until = (p_quote ->> 'valid_until')::date,
      vat_enabled = coalesce((p_quote ->> 'vat_enabled')::boolean, false),
      notes = nullif(p_quote ->> 'notes', ''),
      terms = nullif(p_quote ->> 'terms', '')
    where id = v_id;
    if not found then
      raise exception 'Devis introuvable.' using errcode = 'P0002';
    end if;
    delete from public.quote_lines where quote_id = v_id;
  end if;

  insert into public.quote_lines (quote_id, position, description, agent_count, duration, unit, unit_price)
  select v_id, l.ord::smallint,
         l.value ->> 'description',
         (l.value ->> 'agent_count')::int,
         (l.value ->> 'duration')::numeric,
         (l.value ->> 'unit')::public.quote_unit,
         (l.value ->> 'unit_price')::bigint
    from jsonb_array_elements(p_lines) with ordinality as l(value, ord);

  return v_id;
end;
$$;

-- Copie d'un devis existant en nouveau brouillon (validité de 30 jours).
create function public.duplicate_quote(p_id uuid)
returns uuid
language plpgsql security invoker
as $$
declare
  v_id uuid;
begin
  insert into public.quotes (client_id, site_id, title, issue_date, valid_until, vat_enabled, vat_rate, notes, terms)
  select client_id, site_id, title, public.today_local(), public.today_local() + 30,
         vat_enabled, vat_rate, notes, terms
    from public.quotes where id = p_id
  returning id into v_id;
  if v_id is null then
    raise exception 'Devis introuvable.' using errcode = 'P0002';
  end if;

  insert into public.quote_lines (quote_id, position, description, agent_count, duration, unit, unit_price)
  select v_id, position, description, agent_count, duration, unit, unit_price
    from public.quote_lines where quote_id = p_id order by position;

  return v_id;
end;
$$;

revoke execute on function public.save_quote(uuid, jsonb, jsonb) from public, anon;
revoke execute on function public.duplicate_quote(uuid) from public, anon;
grant execute on function public.save_quote(uuid, jsonb, jsonb) to authenticated;
grant execute on function public.duplicate_quote(uuid) to authenticated;

-- Journal d'activité ------------------------------------------------------------
-- Les mises à jour de totaux déclenchées par les lignes ne sont pas journalisées.
create trigger audit_quotes after insert or delete on public.quotes
  for each row execute function public.audit_row('reference', 'title');
create trigger audit_quotes_update after update on public.quotes
  for each row
  when (
    old.status is distinct from new.status or
    old.client_id is distinct from new.client_id or
    old.site_id is distinct from new.site_id or
    old.title is distinct from new.title or
    old.issue_date is distinct from new.issue_date or
    old.valid_until is distinct from new.valid_until or
    old.vat_enabled is distinct from new.vat_enabled or
    old.notes is distinct from new.notes or
    old.terms is distinct from new.terms
  )
  execute function public.audit_row('reference', 'title');

-- Droits et RLS -----------------------------------------------------------------
revoke all on public.quotes, public.quote_lines from anon;
grant select, insert, update, delete on public.quotes, public.quote_lines to authenticated;
grant all on public.quotes, public.quote_lines to service_role;

alter table public.quotes enable row level security;
alter table public.quote_lines enable row level security;

create policy "quotes: lecture" on public.quotes
  for select to authenticated using ((select public.has_role('admin', 'operations')));
create policy "quotes: création" on public.quotes
  for insert to authenticated with check ((select public.has_role('admin', 'operations')));
create policy "quotes: modification" on public.quotes
  for update to authenticated
  using ((select public.has_role('admin', 'operations')))
  with check ((select public.has_role('admin', 'operations')));
create policy "quotes: suppression" on public.quotes
  for delete to authenticated using ((select public.has_role('admin', 'operations')));

create policy "quote_lines: lecture" on public.quote_lines
  for select to authenticated using ((select public.has_role('admin', 'operations')));
create policy "quote_lines: création" on public.quote_lines
  for insert to authenticated with check ((select public.has_role('admin', 'operations')));
create policy "quote_lines: modification" on public.quote_lines
  for update to authenticated
  using ((select public.has_role('admin', 'operations')))
  with check ((select public.has_role('admin', 'operations')));
create policy "quote_lines: suppression" on public.quote_lines
  for delete to authenticated using ((select public.has_role('admin', 'operations')));
