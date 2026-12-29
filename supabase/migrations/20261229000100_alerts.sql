-- =============================================================================
-- Africa Security : module Alertes
-- Un client déclenche une alerte depuis l'application mobile, avec sa position
-- GPS au moment de l'appui. Les administrateurs et responsables opérationnels
-- la voient en temps réel sur la carte et la traitent.
-- Un seul compte mobile par client, une position fixe par alerte.
-- À exécuter après 20261209000200_mail_settings.sql.
-- =============================================================================

create type public.alert_status as enum ('nouvelle', 'prise_en_charge', 'resolue', 'fausse_alerte');

-- -----------------------------------------------------------------------------
-- Compte mobile du client : la personne autorisée à déclencher une alerte.
-- Ce compte n'a pas de profil (public.profiles), donc aucun rôle : il ne voit
-- ni l'administration, ni les données des autres clients.
-- -----------------------------------------------------------------------------
create table public.client_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  client_id uuid not null unique references public.clients (id) on delete cascade,
  email text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger client_accounts_updated_at before update on public.client_accounts
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Alertes et historique des statuts
-- -----------------------------------------------------------------------------
create table public.alerts (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  client_id uuid not null references public.clients (id) on delete restrict,
  triggered_by uuid references auth.users (id) on delete set null default auth.uid(),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  -- Précision du GPS en mètres, si le téléphone la fournit.
  accuracy double precision check (accuracy >= 0),
  message text check (message is null or char_length(message) <= 500),
  status public.alert_status not null default 'nouvelle',
  triggered_at timestamptz not null default now(),
  acknowledged_at timestamptz,
  closed_at timestamptz,
  updated_at timestamptz not null default now()
);

create index alerts_status_date_idx on public.alerts (status, triggered_at desc);
create index alerts_client_idx on public.alerts (client_id, triggered_at desc);

create trigger alerts_updated_at before update on public.alerts
  for each row execute function public.set_updated_at();

create table public.alert_status_history (
  id uuid primary key default gen_random_uuid(),
  alert_id uuid not null references public.alerts (id) on delete cascade,
  from_status public.alert_status,
  to_status public.alert_status not null,
  comment text,
  changed_by uuid references auth.users (id) on delete set null default auth.uid(),
  changed_at timestamptz not null default now()
);

create index alert_status_history_alert_idx
  on public.alert_status_history (alert_id, changed_at);

-- Référence ALR-AAAA-NNNN, fixée à la création --------------------------------
create function public.alerts_before_insert()
returns trigger language plpgsql
as $$
declare
  v_year text := to_char(now() at time zone public.app_timezone(), 'YYYY');
  v_next int;
begin
  perform pg_advisory_xact_lock(hashtext('alerts_reference'));
  select coalesce(max(substring(reference from 10)::int), 0) + 1
    into v_next
    from public.alerts
   where reference like 'ALR-' || v_year || '-%';
  new.reference := 'ALR-' || v_year || '-' || lpad(v_next::text, 4, '0');
  return new;
end;
$$;

create trigger alerts_before_insert before insert on public.alerts
  for each row execute function public.alerts_before_insert();

-- Transitions de statut. Une alerte close par erreur peut être rouverte.
create function public.alerts_before_update()
returns trigger language plpgsql
as $$
begin
  if new.status <> old.status then
    if not (
      (old.status = 'nouvelle'        and new.status in ('prise_en_charge', 'resolue', 'fausse_alerte')) or
      (old.status = 'prise_en_charge' and new.status in ('resolue', 'fausse_alerte')) or
      (old.status in ('resolue', 'fausse_alerte') and new.status = 'prise_en_charge')
    ) then
      raise exception 'Changement de statut non autorisé.' using errcode = 'P0001';
    end if;

    new.acknowledged_at := coalesce(old.acknowledged_at, now());
    new.closed_at := case when new.status in ('resolue', 'fausse_alerte') then now() end;
  end if;
  return new;
end;
$$;

create trigger alerts_before_update before update on public.alerts
  for each row execute function public.alerts_before_update();

-- Écrit dans l'historique : security definer car la table n'a pas de politique d'écriture.
create function public.alerts_log_status()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.alert_status_history (alert_id, from_status, to_status, changed_by)
    values (new.id, null, new.status, auth.uid());
  elsif new.status <> old.status then
    insert into public.alert_status_history (alert_id, from_status, to_status, comment, changed_by)
    values (new.id, old.status, new.status,
            nullif(current_setting('app.alert_status_comment', true), ''), auth.uid());
  end if;
  return null;
end;
$$;

create trigger alerts_log_status after insert or update on public.alerts
  for each row execute function public.alerts_log_status();

-- Journal d'activité
create trigger audit_alerts after insert or update or delete on public.alerts
  for each row execute function public.audit_row('reference');
create trigger audit_client_accounts after insert or update or delete on public.client_accounts
  for each row execute function public.audit_row('email');

-- -----------------------------------------------------------------------------
-- Déclenchement par le client. Seul moyen de créer une alerte depuis l'API :
-- le client est déduit du compte connecté, jamais transmis par le téléphone.
-- Un second envoi dans les 30 secondes (double appui, réseau instable) renvoie
-- l'alerte déjà créée au lieu d'en ajouter une.
-- -----------------------------------------------------------------------------
create function public.trigger_alert(
  p_latitude double precision,
  p_longitude double precision,
  p_accuracy double precision default null,
  p_message text default null
) returns public.alerts
language plpgsql security definer set search_path = ''
as $$
declare
  v_client_id uuid;
  v_alert public.alerts;
begin
  select a.client_id into v_client_id
    from public.client_accounts a
    join public.clients c on c.id = a.client_id
   where a.user_id = auth.uid() and a.is_active and c.status = 'actif';
  if v_client_id is null then
    raise exception 'Compte client inactif ou inconnu.' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtext('alert_' || v_client_id::text));
  select * into v_alert
    from public.alerts
   where client_id = v_client_id
     and status = 'nouvelle'
     and triggered_at > now() - interval '30 seconds'
   order by triggered_at desc
   limit 1;
  if found then return v_alert; end if;

  insert into public.alerts (reference, client_id, latitude, longitude, accuracy, message)
  values ('', v_client_id, p_latitude, p_longitude, p_accuracy, nullif(trim(p_message), ''))
  returning * into v_alert;
  return v_alert;
end;
$$;

-- Changement de statut par l'équipe, avec commentaire historisé.
create function public.change_alert_status(
  p_alert_id uuid,
  p_status public.alert_status,
  p_comment text default null
) returns public.alerts
language plpgsql security invoker set search_path = ''
as $$
declare
  v_alert public.alerts;
begin
  perform set_config('app.alert_status_comment', coalesce(p_comment, ''), true);
  update public.alerts set status = p_status
   where id = p_alert_id
  returning * into v_alert;

  if not found then
    raise exception 'Alerte introuvable ou accès refusé.' using errcode = 'P0002';
  end if;
  perform set_config('app.alert_status_comment', '', true);
  return v_alert;
end;
$$;

-- -----------------------------------------------------------------------------
-- Droits et RLS
-- -----------------------------------------------------------------------------
revoke all on public.client_accounts, public.alerts, public.alert_status_history from anon, authenticated;
grant select on public.client_accounts, public.alerts, public.alert_status_history to authenticated;
-- Seul le statut d'une alerte est modifiable : ni la position, ni l'heure.
grant update (status) on public.alerts to authenticated;
grant all on public.client_accounts, public.alerts, public.alert_status_history to service_role;

alter table public.client_accounts enable row level security;
alter table public.alerts enable row level security;
alter table public.alert_status_history enable row level security;

-- Création et modification des comptes par Server Action avec la clé secrète.
create policy "client_accounts: son compte, admin ou operations" on public.client_accounts
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role('admin', 'operations')));

create policy "alerts: lecture" on public.alerts
  for select to authenticated using ((select public.has_role('admin', 'operations')));
create policy "alerts: modification" on public.alerts
  for update to authenticated
  using ((select public.has_role('admin', 'operations')))
  with check ((select public.has_role('admin', 'operations')));

create policy "alert_status_history: lecture" on public.alert_status_history
  for select to authenticated using ((select public.has_role('admin', 'operations')));

revoke execute on function public.trigger_alert(double precision, double precision, double precision, text) from public, anon;
revoke execute on function public.change_alert_status(uuid, public.alert_status, text) from public, anon;
grant execute on function public.trigger_alert(double precision, double precision, double precision, text) to authenticated;
grant execute on function public.change_alert_status(uuid, public.alert_status, text) to authenticated;

-- Temps réel : la carte reçoit chaque alerte dès son enregistrement.
-- Le RLS s'applique aussi à la diffusion.
alter publication supabase_realtime add table public.alerts;
