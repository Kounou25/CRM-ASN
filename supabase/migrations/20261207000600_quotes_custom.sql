-- =============================================================================
-- Africa Security : devis personnalisables
--  - client choisi parmi les clients OU saisi directement (coordonnées stockées
--    sur le devis, telles qu'imprimées) ;
--  - plus de site concerné ;
--  - lignes libres : désignation, quantité, unité libre, prix unitaire ;
--  - texte d'introduction et taux de TVA modifiable.
-- À exécuter après 20261207000500_quotes.sql.
-- =============================================================================

-- Coordonnées du client sur le devis ------------------------------------------
alter table public.quotes
  add column client_name text,
  add column client_contact text,
  add column client_phone text,
  add column client_email text,
  add column client_address text,
  add column intro text;

-- Reprise des données existantes sans déclencher les règles métier.
alter table public.quotes disable trigger user;
alter table public.quote_lines disable trigger user;

update public.quotes q set
  client_name = c.name,
  client_contact = c.contact_name,
  client_phone = c.phone,
  client_email = c.email,
  client_address = nullif(concat_ws(E'\n', c.address, nullif(concat_ws(', ', c.city, c.region), '')), '')
from public.clients c
where c.id = q.client_id;

alter table public.quotes
  alter column client_name set not null,
  add constraint quotes_client_name_check check (char_length(trim(client_name)) between 1 and 200),
  alter column client_id drop not null;

-- Le site concerné disparaît (le journal d'activité en dépendait) ---------------
drop trigger audit_quotes_update on public.quotes;
alter table public.quotes drop column site_id;

-- Lignes libres ----------------------------------------------------------------
alter table public.quote_lines
  add column quantity numeric(12, 2),
  add column unit_label text check (unit_label is null or char_length(unit_label) <= 40);

update public.quote_lines set
  quantity = agent_count * duration,
  unit_label = case unit
    when 'forfait' then 'forfait'
    else 'agent × ' || unit::text
  end;

alter table public.quote_lines
  drop column line_total,
  drop column agent_count,
  drop column duration,
  drop column unit,
  alter column quantity set not null,
  add constraint quote_lines_quantity_check check (quantity > 0 and quantity <= 1000000),
  add column line_total bigint generated always as (round(quantity * unit_price)::bigint) stored;

alter table public.quote_lines rename column unit_label to unit;
drop type public.quote_unit;

alter table public.quotes enable trigger user;
alter table public.quote_lines enable trigger user;

-- Triggers mis à jour ------------------------------------------------------------
create or replace function public.quotes_before_insert()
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
  return new;
end;
$$;

create or replace function public.quotes_before_update()
returns trigger language plpgsql
as $$
begin
  new.reference := old.reference;
  new.created_by := old.created_by;

  -- Le contenu d'un devis n'est modifiable qu'en brouillon.
  if old.status <> 'brouillon' and (
       new.client_id is distinct from old.client_id or
       new.client_name is distinct from old.client_name or
       new.client_contact is distinct from old.client_contact or
       new.client_phone is distinct from old.client_phone or
       new.client_email is distinct from old.client_email or
       new.client_address is distinct from old.client_address or
       new.title is distinct from old.title or
       new.intro is distinct from old.intro or
       new.issue_date is distinct from old.issue_date or
       new.valid_until is distinct from old.valid_until or
       new.vat_enabled is distinct from old.vat_enabled or
       new.vat_rate is distinct from old.vat_rate or
       new.notes is distinct from old.notes or
       new.terms is distinct from old.terms
     ) then
    raise exception 'Seul un devis en brouillon peut être modifié.' using errcode = 'P0001';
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

create trigger audit_quotes_update after update on public.quotes
  for each row
  when (
    old.status is distinct from new.status or
    old.client_id is distinct from new.client_id or
    old.client_name is distinct from new.client_name or
    old.title is distinct from new.title or
    old.intro is distinct from new.intro or
    old.issue_date is distinct from new.issue_date or
    old.valid_until is distinct from new.valid_until or
    old.vat_enabled is distinct from new.vat_enabled or
    old.vat_rate is distinct from new.vat_rate or
    old.notes is distinct from new.notes or
    old.terms is distinct from new.terms
  )
  execute function public.audit_row('reference', 'title');

-- Enregistrement ------------------------------------------------------------------
-- p_quote : { client_id, client_name, client_contact, client_phone, client_email,
--             client_address, title, intro, issue_date, valid_until, vat_enabled,
--             vat_rate, notes, terms }
-- p_lines : [{ description, quantity, unit, unit_price }]
create or replace function public.save_quote(p_id uuid, p_quote jsonb, p_lines jsonb)
returns uuid
language plpgsql security invoker
as $$
declare
  v_id uuid := p_id;
  v_q record;
begin
  if jsonb_array_length(coalesce(p_lines, '[]'::jsonb)) = 0 then
    raise exception 'Ajoutez au moins une ligne au devis.' using errcode = 'P0001';
  end if;

  select
    nullif(p_quote ->> 'client_id', '')::uuid as client_id,
    p_quote ->> 'client_name' as client_name,
    nullif(p_quote ->> 'client_contact', '') as client_contact,
    nullif(p_quote ->> 'client_phone', '') as client_phone,
    nullif(p_quote ->> 'client_email', '') as client_email,
    nullif(p_quote ->> 'client_address', '') as client_address,
    p_quote ->> 'title' as title,
    nullif(p_quote ->> 'intro', '') as intro,
    (p_quote ->> 'issue_date')::date as issue_date,
    (p_quote ->> 'valid_until')::date as valid_until,
    coalesce((p_quote ->> 'vat_enabled')::boolean, false) as vat_enabled,
    coalesce((p_quote ->> 'vat_rate')::numeric, 19) as vat_rate,
    nullif(p_quote ->> 'notes', '') as notes,
    nullif(p_quote ->> 'terms', '') as terms
  into v_q;

  if v_id is null then
    insert into public.quotes (
      client_id, client_name, client_contact, client_phone, client_email, client_address,
      title, intro, issue_date, valid_until, vat_enabled, vat_rate, notes, terms
    ) values (
      v_q.client_id, v_q.client_name, v_q.client_contact, v_q.client_phone, v_q.client_email, v_q.client_address,
      v_q.title, v_q.intro, v_q.issue_date, v_q.valid_until, v_q.vat_enabled, v_q.vat_rate, v_q.notes, v_q.terms
    ) returning id into v_id;
  else
    update public.quotes set
      client_id = v_q.client_id,
      client_name = v_q.client_name,
      client_contact = v_q.client_contact,
      client_phone = v_q.client_phone,
      client_email = v_q.client_email,
      client_address = v_q.client_address,
      title = v_q.title,
      intro = v_q.intro,
      issue_date = v_q.issue_date,
      valid_until = v_q.valid_until,
      vat_enabled = v_q.vat_enabled,
      vat_rate = v_q.vat_rate,
      notes = v_q.notes,
      terms = v_q.terms
    where id = v_id;
    if not found then
      raise exception 'Devis introuvable.' using errcode = 'P0002';
    end if;
    delete from public.quote_lines where quote_id = v_id;
  end if;

  insert into public.quote_lines (quote_id, position, description, quantity, unit, unit_price)
  select v_id, l.ord::smallint,
         l.value ->> 'description',
         (l.value ->> 'quantity')::numeric,
         nullif(trim(l.value ->> 'unit'), ''),
         (l.value ->> 'unit_price')::bigint
    from jsonb_array_elements(p_lines) with ordinality as l(value, ord);

  return v_id;
end;
$$;

-- Copie d'un devis en nouveau brouillon, daté du jour et valable 30 jours.
create or replace function public.duplicate_quote(p_id uuid)
returns uuid
language plpgsql security invoker
as $$
declare
  v_id uuid;
begin
  insert into public.quotes (
    client_id, client_name, client_contact, client_phone, client_email, client_address,
    title, intro, issue_date, valid_until, vat_enabled, vat_rate, notes, terms
  )
  select client_id, client_name, client_contact, client_phone, client_email, client_address,
         title, intro, public.today_local(), public.today_local() + 30, vat_enabled, vat_rate, notes, terms
    from public.quotes where id = p_id
  returning id into v_id;
  if v_id is null then
    raise exception 'Devis introuvable.' using errcode = 'P0002';
  end if;

  insert into public.quote_lines (quote_id, position, description, quantity, unit, unit_price)
  select v_id, position, description, quantity, unit, unit_price
    from public.quote_lines where quote_id = p_id order by position;

  return v_id;
end;
$$;
