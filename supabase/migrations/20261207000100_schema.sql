-- =============================================================================
-- ASN Admin : schéma de la base (entreprise unique)
-- Types, tables, index, triggers et règles métier.
-- =============================================================================

create extension if not exists pg_trgm with schema extensions;

-- -----------------------------------------------------------------------------
-- Types énumérés
-- -----------------------------------------------------------------------------
create type public.app_role as enum ('admin', 'operations', 'rh');
create type public.record_status as enum ('actif', 'inactif');
create type public.employee_status as enum ('actif', 'inactif', 'archive');
create type public.employee_function as enum (
  'agent_securite', 'chef_poste', 'superviseur', 'controleur',
  'chauffeur', 'administratif', 'autre'
);
create type public.gender as enum ('homme', 'femme');
create type public.client_type as enum ('entreprise', 'particulier');
create type public.presence_status as enum ('present', 'absent', 'en_retard');
create type public.incident_category as enum (
  'absence', 'retard', 'intrusion', 'vol', 'degradation', 'incendie', 'conflit', 'autre'
);
create type public.incident_severity as enum ('faible', 'moyen', 'eleve', 'critique');
create type public.incident_status as enum ('nouveau', 'en_cours', 'resolu', 'cloture');

-- -----------------------------------------------------------------------------
-- Fonctions utilitaires
-- -----------------------------------------------------------------------------

-- Fuseau horaire de l'entreprise (Niger, UTC+1). Sert à calculer « aujourd'hui ».
create function public.app_timezone()
returns text language sql immutable
as $$ select 'Africa/Niamey' $$;

create function public.today_local()
returns date language sql stable
as $$ select (now() at time zone public.app_timezone())::date $$;

create function public.set_updated_at()
returns trigger language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Paramètres de l'entreprise (une seule ligne)
-- -----------------------------------------------------------------------------
create table public.company_settings (
  id smallint primary key default 1 check (id = 1),
  name text not null default 'Mon entreprise' check (char_length(trim(name)) between 1 and 200),
  logo_path text,
  address text,
  phone text,
  email text,
  city text,
  region text,
  country text not null default 'Niger',
  currency text not null default 'XOF' check (char_length(currency) = 3),
  date_format text not null default 'dd/MM/yyyy'
    check (date_format in ('dd/MM/yyyy', 'yyyy-MM-dd', 'MM/dd/yyyy')),
  updated_by uuid references auth.users (id) on delete set null default auth.uid(),
  updated_at timestamptz not null default now()
);

insert into public.company_settings (id) values (1);

create trigger company_settings_updated_at before update on public.company_settings
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Personnel
-- -----------------------------------------------------------------------------
create table public.employees (
  id uuid primary key default gen_random_uuid(),
  matricule text not null unique check (char_length(trim(matricule)) between 1 and 30),
  last_name text not null check (char_length(trim(last_name)) between 1 and 100),
  first_name text not null check (char_length(trim(first_name)) between 1 and 100),
  gender public.gender not null,
  birth_date date,
  phone text,
  address text,
  photo_path text,
  job_function public.employee_function not null default 'agent_securite',
  hire_date date not null,
  status public.employee_status not null default 'actif',
  notes text,
  archived_at timestamptz,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (birth_date is null or birth_date < hire_date)
);

create index employees_status_idx on public.employees (status);
create index employees_function_idx on public.employees (job_function);
create index employees_search_idx on public.employees
  using gin ((matricule || ' ' || last_name || ' ' || first_name) extensions.gin_trgm_ops);

create trigger employees_updated_at before update on public.employees
  for each row execute function public.set_updated_at();

create table public.employee_documents (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  doc_type text,
  file_path text not null unique,
  file_size integer check (file_size is null or file_size >= 0),
  mime_type text,
  uploaded_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

create index employee_documents_employee_idx on public.employee_documents (employee_id);

-- -----------------------------------------------------------------------------
-- Comptes utilisateurs (liés à Supabase Auth)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 1 and 200),
  email text not null,
  role public.app_role not null,
  is_active boolean not null default true,
  employee_id uuid unique references public.employees (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Il doit toujours rester au moins un administrateur actif.
create function public.profiles_keep_one_admin()
returns trigger language plpgsql
as $$
begin
  if old.role = 'admin' and old.is_active
     and (tg_op = 'DELETE' or new.role <> 'admin' or not new.is_active)
     and not exists (
       select 1 from public.profiles
       where role = 'admin' and is_active and id <> old.id
     ) then
    raise exception 'Impossible : il doit rester au moins un administrateur actif.'
      using errcode = 'P0001';
  end if;
  return coalesce(new, old);
end;
$$;

create trigger profiles_keep_one_admin before update or delete on public.profiles
  for each row execute function public.profiles_keep_one_admin();

-- -----------------------------------------------------------------------------
-- Clients et sites
-- -----------------------------------------------------------------------------
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  client_type public.client_type not null,
  name text not null check (char_length(trim(name)) between 1 and 200),
  contact_name text,
  phone text,
  email text,
  address text,
  city text,
  region text,
  notes text,
  status public.record_status not null default 'actif',
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index clients_status_idx on public.clients (status);
create index clients_search_idx on public.clients
  using gin ((name || ' ' || coalesce(contact_name, '')) extensions.gin_trgm_ops);

create trigger clients_updated_at before update on public.clients
  for each row execute function public.set_updated_at();

create table public.sites (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete restrict,
  name text not null check (char_length(trim(name)) between 1 and 200),
  description text,
  address text,
  city text,
  region text,
  contact_name text,
  contact_phone text,
  required_headcount integer not null default 1 check (required_headcount between 1 and 500),
  surveillance_type text,
  service_start_time time,
  service_end_time time,
  service_days smallint[] not null default '{1,2,3,4,5,6,7}'
    check (cardinality(service_days) between 1 and 7 and service_days <@ '{1,2,3,4,5,6,7}'::smallint[]),
  status public.record_status not null default 'actif',
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (client_id, name)
);

create index sites_client_idx on public.sites (client_id);
create index sites_status_idx on public.sites (status);
create index sites_search_idx on public.sites
  using gin ((name || ' ' || coalesce(city, '')) extensions.gin_trgm_ops);

create trigger sites_updated_at before update on public.sites
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Équipes
-- -----------------------------------------------------------------------------
create table public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(trim(name)) between 1 and 100),
  description text,
  leader_id uuid references public.employees (id) on delete set null,
  status public.record_status not null default 'actif',
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger teams_updated_at before update on public.teams
  for each row execute function public.set_updated_at();

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  employee_id uuid not null references public.employees (id) on delete cascade,
  joined_on date not null default public.today_local(),
  left_on date,
  created_at timestamptz not null default now(),
  check (left_on is null or left_on >= joined_on)
);

-- Un employé n'appartient qu'à une seule équipe active à la fois.
create unique index team_members_one_active_team_idx
  on public.team_members (employee_id) where left_on is null;
create index team_members_team_idx on public.team_members (team_id) where left_on is null;

-- -----------------------------------------------------------------------------
-- Affectations
-- -----------------------------------------------------------------------------
create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees (id) on delete restrict,
  site_id uuid not null references public.sites (id) on delete restrict,
  team_id uuid references public.teams (id) on delete set null,
  start_date date not null,
  end_date date,
  start_time time not null,
  end_time time not null,
  notes text,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date)
);

create index assignments_employee_period_idx on public.assignments (employee_id, start_date, end_date);
create index assignments_site_period_idx on public.assignments (site_id, start_date, end_date);
create index assignments_team_idx on public.assignments (team_id);

create trigger assignments_updated_at before update on public.assignments
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Rapports de contrôle
-- -----------------------------------------------------------------------------
create table public.control_reports (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites (id) on delete restrict,
  controller_id uuid not null references public.employees (id) on delete restrict,
  controlled_at timestamptz not null,
  notes text,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index control_reports_site_date_idx on public.control_reports (site_id, controlled_at desc);
create index control_reports_date_idx on public.control_reports (controlled_at desc);

create trigger control_reports_updated_at before update on public.control_reports
  for each row execute function public.set_updated_at();

create table public.control_report_agents (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.control_reports (id) on delete cascade,
  employee_id uuid not null references public.employees (id) on delete restrict,
  assignment_id uuid references public.assignments (id) on delete set null,
  presence public.presence_status not null,
  remark text,
  unique (report_id, employee_id)
);

create index control_report_agents_employee_idx on public.control_report_agents (employee_id);

-- -----------------------------------------------------------------------------
-- Incidents
-- -----------------------------------------------------------------------------
create table public.incidents (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text,
  category public.incident_category not null,
  severity public.incident_severity not null,
  site_id uuid not null references public.sites (id) on delete restrict,
  occurred_at timestamptz not null,
  reporter_employee_id uuid references public.employees (id) on delete set null,
  reporter_name text,
  status public.incident_status not null default 'nouveau',
  notes text,
  resolved_at timestamptz,
  closed_at timestamptz,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index incidents_status_date_idx on public.incidents (status, occurred_at desc);
create index incidents_site_idx on public.incidents (site_id, occurred_at desc);
create index incidents_search_idx on public.incidents
  using gin ((reference || ' ' || title) extensions.gin_trgm_ops);

create trigger incidents_updated_at before update on public.incidents
  for each row execute function public.set_updated_at();

create table public.incident_status_history (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents (id) on delete cascade,
  from_status public.incident_status,
  to_status public.incident_status not null,
  comment text,
  changed_by uuid references auth.users (id) on delete set null default auth.uid(),
  changed_at timestamptz not null default now()
);

create index incident_status_history_incident_idx
  on public.incident_status_history (incident_id, changed_at);

-- -----------------------------------------------------------------------------
-- Journal d'activité
-- -----------------------------------------------------------------------------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null check (action in ('insert', 'update', 'delete')),
  table_name text not null,
  record_id text,
  summary text,
  created_at timestamptz not null default now()
);

create index audit_logs_created_idx on public.audit_logs (created_at desc);

-- =============================================================================
-- Règles métier
-- =============================================================================

-- Deux créneaux quotidiens (avec services de nuit) sont-ils en conflit
-- sur deux périodes de dates ? Fin <= début : le service finit le lendemain.
-- Début = fin : service de 24 h.
create function public.assignments_conflict(
  sd1 date, ed1 date, st1 time, et1 time,
  sd2 date, ed2 date, st2 time, et2 time
) returns boolean language plpgsql immutable
as $$
declare
  a1 int := extract(epoch from st1)::int / 60;
  a2 int := extract(epoch from st2)::int / 60;
  d1 int := (extract(epoch from et1)::int - extract(epoch from st1)::int) / 60;
  d2 int := (extract(epoch from et2)::int - extract(epoch from st2)::int) / 60;
  k int;
begin
  if d1 <= 0 then d1 := d1 + 1440; end if;
  if d2 <= 0 then d2 := d2 + 1440; end if;

  -- k = décalage en jours entre le jour de service de la 1re et celui de la 2de.
  foreach k in array array[-1, 0, 1] loop
    if a1 < a2 + k * 1440 + d2 and a2 + k * 1440 < a1 + d1
       and daterange(sd1, ed1, '[]') && daterange(sd2 - k, ed2 - k, '[]') then
      return true;
    end if;
  end loop;
  return false;
end;
$$;

create function public.employee_label(p_employee_id uuid)
returns text language sql stable
as $$
  select matricule || ' ' || first_name || ' ' || last_name
  from public.employees where id = p_employee_id
$$;

-- Affectations : employé actif, site actif, équipe active, pas de chevauchement.
create function public.assignments_validate()
returns trigger language plpgsql
as $$
declare
  v_conflict record;
begin
  if tg_op = 'INSERT' or new.employee_id is distinct from old.employee_id then
    if not exists (select 1 from public.employees where id = new.employee_id and status = 'actif') then
      raise exception 'L''employé % n''est pas actif : il ne peut pas être affecté.',
        public.employee_label(new.employee_id) using errcode = 'P0001';
    end if;
  end if;

  if tg_op = 'INSERT' or new.site_id is distinct from old.site_id then
    if not exists (select 1 from public.sites where id = new.site_id and status = 'actif') then
      raise exception 'Le site sélectionné n''est pas actif.' using errcode = 'P0001';
    end if;
  end if;

  if new.team_id is not null and (tg_op = 'INSERT' or new.team_id is distinct from old.team_id) then
    if not exists (select 1 from public.teams where id = new.team_id and status = 'actif') then
      raise exception 'L''équipe sélectionnée n''est pas active.' using errcode = 'P0001';
    end if;
  end if;

  if tg_op = 'INSERT'
     or new.employee_id is distinct from old.employee_id
     or new.start_date is distinct from old.start_date
     or new.end_date is distinct from old.end_date
     or new.start_time is distinct from old.start_time
     or new.end_time is distinct from old.end_time then
    select a.start_date, a.end_date, a.start_time, a.end_time, s.name as site_name
      into v_conflict
      from public.assignments a
      join public.sites s on s.id = a.site_id
     where a.employee_id = new.employee_id
       and a.id <> new.id
       and public.assignments_conflict(
             new.start_date, new.end_date, new.start_time, new.end_time,
             a.start_date, a.end_date, a.start_time, a.end_time)
     limit 1;

    if found then
      raise exception 'Chevauchement : % est déjà affecté au site % du % au % (% - %).',
        public.employee_label(new.employee_id), v_conflict.site_name,
        to_char(v_conflict.start_date, 'DD/MM/YYYY'),
        coalesce(to_char(v_conflict.end_date, 'DD/MM/YYYY'), 'sans date de fin'),
        to_char(v_conflict.start_time, 'HH24:MI'), to_char(v_conflict.end_time, 'HH24:MI')
        using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;

create trigger assignments_validate before insert or update on public.assignments
  for each row execute function public.assignments_validate();

-- Sites : client actif à la création ou réactivation ; désactivation bloquée
-- tant que des affectations sont en cours ou programmées.
create function public.sites_guard()
returns trigger language plpgsql
as $$
begin
  if new.status = 'actif' and (tg_op = 'INSERT' or old.status <> 'actif' or new.client_id <> old.client_id) then
    if not exists (select 1 from public.clients where id = new.client_id and status = 'actif') then
      raise exception 'Le client de ce site n''est pas actif.' using errcode = 'P0001';
    end if;
  end if;

  if tg_op = 'UPDATE' and old.status = 'actif' and new.status <> 'actif' then
    if exists (
      select 1 from public.assignments
      where site_id = new.id and (end_date is null or end_date >= public.today_local())
    ) then
      raise exception 'Ce site a des affectations en cours ou programmées. Clôturez-les avant de le désactiver.'
        using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

create trigger sites_guard before insert or update on public.sites
  for each row execute function public.sites_guard();

-- Clients : désactivation bloquée tant que des sites sont actifs.
create function public.clients_guard()
returns trigger language plpgsql
as $$
begin
  if old.status = 'actif' and new.status <> 'actif'
     and exists (select 1 from public.sites where client_id = new.id and status = 'actif') then
    raise exception 'Ce client a des sites actifs. Désactivez-les avant de désactiver le client.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger clients_guard before update on public.clients
  for each row execute function public.clients_guard();

-- Employés : désactivation ou archivage bloqués s'il reste des affectations
-- en cours ou programmées ; l'appartenance à une équipe est clôturée.
create function public.employees_guard()
returns trigger language plpgsql
as $$
begin
  if old.status = 'actif' and new.status <> 'actif' then
    if exists (
      select 1 from public.assignments
      where employee_id = new.id and (end_date is null or end_date >= public.today_local())
    ) then
      raise exception 'Cet employé a des affectations en cours ou programmées. Clôturez-les d''abord.'
        using errcode = 'P0001';
    end if;
  end if;

  if new.status = 'archive' and old.status <> 'archive' then
    new.archived_at := now();
  elsif new.status <> 'archive' then
    new.archived_at := null;
  end if;
  return new;
end;
$$;

create trigger employees_guard before update on public.employees
  for each row execute function public.employees_guard();

create function public.employees_after_deactivate()
returns trigger language plpgsql
as $$
begin
  if old.status = 'actif' and new.status <> 'actif' then
    update public.team_members set left_on = greatest(joined_on, public.today_local())
     where employee_id = new.id and left_on is null;
  end if;
  return null;
end;
$$;

create trigger employees_after_deactivate after update on public.employees
  for each row execute function public.employees_after_deactivate();

-- Membres d'équipe : employé actif et équipe active.
create function public.team_members_validate()
returns trigger language plpgsql
as $$
declare
  v_team text;
begin
  if not exists (select 1 from public.employees where id = new.employee_id and status = 'actif') then
    raise exception 'Seuls les employés actifs peuvent intégrer une équipe.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.teams where id = new.team_id and status = 'actif') then
    raise exception 'Cette équipe n''est pas active.' using errcode = 'P0001';
  end if;
  if new.left_on is null then
    select t.name into v_team
      from public.team_members m join public.teams t on t.id = m.team_id
     where m.employee_id = new.employee_id and m.left_on is null and m.id <> new.id;
    if found then
      raise exception '% fait déjà partie de l''équipe %.',
        public.employee_label(new.employee_id), v_team using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

create trigger team_members_validate before insert on public.team_members
  for each row execute function public.team_members_validate();

-- Un membre qui quitte l'équipe n'en est plus le responsable.
create function public.team_members_after_leave()
returns trigger language plpgsql
as $$
begin
  if old.left_on is null and new.left_on is not null then
    update public.teams set leader_id = null
     where id = new.team_id and leader_id = new.employee_id;
  end if;
  return null;
end;
$$;

create trigger team_members_after_leave after update on public.team_members
  for each row execute function public.team_members_after_leave();

-- Équipes : responsable actif, ajouté comme membre ; désactivation = fin des appartenances.
create function public.teams_validate()
returns trigger language plpgsql
as $$
begin
  if new.leader_id is not null and (tg_op = 'INSERT' or new.leader_id is distinct from old.leader_id) then
    if not exists (select 1 from public.employees where id = new.leader_id and status = 'actif') then
      raise exception 'Le responsable doit être un employé actif.' using errcode = 'P0001';
    end if;
    if new.status <> 'actif' then
      raise exception 'Une équipe inactive ne peut pas recevoir de responsable.' using errcode = 'P0001';
    end if;
  end if;
  if tg_op = 'UPDATE' and old.status = 'actif' and new.status <> 'actif' then
    new.leader_id := null;
  end if;
  return new;
end;
$$;

create trigger teams_validate before insert or update on public.teams
  for each row execute function public.teams_validate();

create function public.teams_after_change()
returns trigger language plpgsql
as $$
begin
  if new.leader_id is not null and not exists (
    select 1 from public.team_members
    where team_id = new.id and employee_id = new.leader_id and left_on is null
  ) then
    insert into public.team_members (team_id, employee_id) values (new.id, new.leader_id);
  end if;

  if tg_op = 'UPDATE' and old.status = 'actif' and new.status <> 'actif' then
    update public.team_members set left_on = greatest(joined_on, public.today_local())
     where team_id = new.id and left_on is null;
  end if;
  return null;
end;
$$;

create trigger teams_after_change after insert or update on public.teams
  for each row execute function public.teams_after_change();

-- Incidents : référence INC-AAAA-NNNN, transitions de statut, historique.
create function public.incidents_before_insert()
returns trigger language plpgsql
as $$
declare
  v_year text := to_char(now() at time zone public.app_timezone(), 'YYYY');
  v_next int;
begin
  perform pg_advisory_xact_lock(hashtext('incidents_reference'));
  select coalesce(max(substring(reference from 10)::int), 0) + 1
    into v_next
    from public.incidents
   where reference like 'INC-' || v_year || '-%';
  new.reference := 'INC-' || v_year || '-' || lpad(v_next::text, 4, '0');

  if new.status in ('resolu', 'cloture') then new.resolved_at := coalesce(new.resolved_at, now()); end if;
  if new.status = 'cloture' then new.closed_at := coalesce(new.closed_at, now()); end if;
  return new;
end;
$$;

create trigger incidents_before_insert before insert on public.incidents
  for each row execute function public.incidents_before_insert();

create function public.incidents_before_update()
returns trigger language plpgsql
as $$
begin
  if old.status = 'cloture' then
    raise exception 'Cet incident est clôturé : il ne peut plus être modifié.' using errcode = 'P0001';
  end if;

  new.reference := old.reference;

  if new.status <> old.status then
    if not (
      (old.status = 'nouveau'  and new.status in ('en_cours', 'resolu', 'cloture')) or
      (old.status = 'en_cours' and new.status in ('resolu', 'cloture')) or
      (old.status = 'resolu'   and new.status in ('en_cours', 'cloture'))
    ) then
      raise exception 'Changement de statut non autorisé.' using errcode = 'P0001';
    end if;

    if new.status = 'resolu' then new.resolved_at := now(); end if;
    if new.status = 'en_cours' then new.resolved_at := null; end if;
    if new.status = 'cloture' then
      new.closed_at := now();
      new.resolved_at := coalesce(old.resolved_at, now());
    end if;
  end if;
  return new;
end;
$$;

create trigger incidents_before_update before update on public.incidents
  for each row execute function public.incidents_before_update();

-- Écrit dans l'historique : security definer car la table n'a pas de politique d'écriture.
create function public.incidents_log_status()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.incident_status_history (incident_id, from_status, to_status, changed_by)
    values (new.id, null, new.status, auth.uid());
  elsif new.status <> old.status then
    insert into public.incident_status_history (incident_id, from_status, to_status, comment, changed_by)
    values (new.id, old.status, new.status,
            nullif(current_setting('app.incident_status_comment', true), ''), auth.uid());
  end if;
  return null;
end;
$$;

create trigger incidents_log_status after insert or update on public.incidents
  for each row execute function public.incidents_log_status();

-- =============================================================================
-- Journal d'activité (alimente « Activités récentes »)
-- Arguments du trigger : colonnes qui composent le libellé de la ligne.
-- =============================================================================
create function public.audit_row()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_row jsonb := to_jsonb(coalesce(new, old));
  v_label text := '';
  v_col text;
begin
  foreach v_col in array tg_argv loop
    v_label := trim(v_label || ' ' || coalesce(v_row ->> v_col, ''));
  end loop;

  insert into public.audit_logs (actor_id, action, table_name, record_id, summary)
  values (auth.uid(), lower(tg_op), tg_table_name, v_row ->> 'id', nullif(v_label, ''));
  return null;
end;
$$;

create trigger audit_employees after insert or update or delete on public.employees
  for each row execute function public.audit_row('matricule', 'first_name', 'last_name');
create trigger audit_clients after insert or update or delete on public.clients
  for each row execute function public.audit_row('name');
create trigger audit_sites after insert or update or delete on public.sites
  for each row execute function public.audit_row('name');
create trigger audit_teams after insert or update or delete on public.teams
  for each row execute function public.audit_row('name');
create trigger audit_assignments after insert or update or delete on public.assignments
  for each row execute function public.audit_row('start_date', 'end_date');
create trigger audit_control_reports after insert or update or delete on public.control_reports
  for each row execute function public.audit_row('controlled_at');
create trigger audit_incidents after insert or update or delete on public.incidents
  for each row execute function public.audit_row('reference', 'title');
create trigger audit_profiles after insert or update or delete on public.profiles
  for each row execute function public.audit_row('full_name', 'role');
create trigger audit_company_settings after update on public.company_settings
  for each row execute function public.audit_row('name');

-- =============================================================================
-- Vues et fonctions appelées par l'application
-- =============================================================================

-- Affectations avec statut calculé et libellés (respecte le RLS de l'appelant).
create view public.assignments_view with (security_invoker = true) as
select
  a.*,
  case
    when a.start_date > public.today_local() then 'programmee'
    when a.end_date is not null and a.end_date < public.today_local() then 'terminee'
    else 'en_cours'
  end as status,
  e.matricule,
  e.first_name,
  e.last_name,
  s.name as site_name,
  s.client_id,
  c.name as client_name,
  t.name as team_name
from public.assignments a
join public.employees e on e.id = a.employee_id
join public.sites s on s.id = a.site_id
join public.clients c on c.id = s.client_id
left join public.teams t on t.id = a.team_id;

-- Création de plusieurs affectations en une seule transaction (tout ou rien).
create function public.create_assignments(
  p_employee_ids uuid[],
  p_site_id uuid,
  p_team_id uuid,
  p_start_date date,
  p_end_date date,
  p_start_time time,
  p_end_time time,
  p_notes text
) returns setof public.assignments
language sql security invoker
as $$
  insert into public.assignments
    (employee_id, site_id, team_id, start_date, end_date, start_time, end_time, notes)
  select distinct emp, p_site_id, p_team_id, p_start_date, p_end_date, p_start_time, p_end_time, p_notes
  from unnest(p_employee_ids) as emp
  returning *;
$$;

-- Agents attendus sur un site à un instant donné (préremplissage des rapports).
create function public.expected_agents(p_site_id uuid, p_at timestamptz)
returns table (
  assignment_id uuid,
  employee_id uuid,
  matricule text,
  first_name text,
  last_name text,
  start_time time,
  end_time time
)
language sql stable security invoker
as $$
  with local as (
    select (p_at at time zone public.app_timezone())::date as d,
           (p_at at time zone public.app_timezone())::time as t
  )
  select a.id, e.id, e.matricule, e.first_name, e.last_name, a.start_time, a.end_time
  from public.assignments a
  join public.employees e on e.id = a.employee_id
  cross join local
  where a.site_id = p_site_id
    and (
      -- Service qui a commencé le jour même.
      (a.start_date <= local.d and (a.end_date is null or a.end_date >= local.d)
        and (
          a.start_time = a.end_time
          or (a.start_time < a.end_time and local.t >= a.start_time and local.t < a.end_time)
          or (a.start_time > a.end_time and local.t >= a.start_time)
        ))
      -- Service de nuit commencé la veille.
      or (a.start_date <= local.d - 1 and (a.end_date is null or a.end_date >= local.d - 1)
        and a.start_time >= a.end_time and local.t < a.end_time)
    )
  order by e.last_name, e.first_name;
$$;

-- Changement de statut d'un incident avec commentaire historisé.
create function public.change_incident_status(
  p_incident_id uuid,
  p_status public.incident_status,
  p_comment text
) returns public.incidents
language plpgsql security invoker
as $$
declare
  v_incident public.incidents;
begin
  perform set_config('app.incident_status_comment', coalesce(p_comment, ''), true);
  update public.incidents set status = p_status
   where id = p_incident_id
  returning * into v_incident;

  if not found then
    raise exception 'Incident introuvable ou accès refusé.' using errcode = 'P0002';
  end if;
  perform set_config('app.incident_status_comment', '', true);
  return v_incident;
end;
$$;

-- Effectif affecté par site à une date donnée.
create function public.site_staffing(p_date date default public.today_local())
returns table (site_id uuid, required_headcount integer, assigned_count bigint)
language sql stable security invoker
as $$
  select s.id, s.required_headcount, count(distinct a.employee_id)
  from public.sites s
  left join public.assignments a
    on a.site_id = s.id
   and a.start_date <= p_date
   and (a.end_date is null or a.end_date >= p_date)
  group by s.id, s.required_headcount;
$$;
