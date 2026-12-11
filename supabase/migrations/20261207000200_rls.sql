-- =============================================================================
-- ASN Admin : rôles et Row Level Security
-- Aucune politique pour « anon » : un visiteur non connecté ne lit rien.
-- =============================================================================

-- Rôle de l'utilisateur connecté, uniquement si son compte est actif.
create function public.auth_role()
returns public.app_role
language sql stable security definer set search_path = ''
as $$
  select role from public.profiles where id = auth.uid() and is_active
$$;

create function public.has_role(variadic roles public.app_role[])
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(public.auth_role() = any (roles), false)
$$;

revoke execute on function public.auth_role() from public, anon;
revoke execute on function public.has_role(public.app_role[]) from public, anon;
grant execute on function public.auth_role() to authenticated;
grant execute on function public.has_role(public.app_role[]) to authenticated;

-- Droits de base : le RLS filtre ensuite ligne par ligne.
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

alter table public.company_settings enable row level security;
alter table public.profiles enable row level security;
alter table public.employees enable row level security;
alter table public.employee_documents enable row level security;
alter table public.clients enable row level security;
alter table public.sites enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.assignments enable row level security;
alter table public.control_reports enable row level security;
alter table public.control_report_agents enable row level security;
alter table public.incidents enable row level security;
alter table public.incident_status_history enable row level security;
alter table public.audit_logs enable row level security;

-- Paramètres de l'entreprise -----------------------------------------------------
create policy "company_settings: lecture" on public.company_settings
  for select to authenticated using ((select public.has_role('admin', 'operations', 'rh')));
create policy "company_settings: modification admin" on public.company_settings
  for update to authenticated
  using ((select public.has_role('admin'))) with check ((select public.has_role('admin')));

-- Comptes ------------------------------------------------------------------------
-- Création et modification par Server Action avec la clé secrète (contourne le RLS).
create policy "profiles: sa ligne ou admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.has_role('admin')));

-- Personnel ----------------------------------------------------------------------
create policy "employees: lecture" on public.employees
  for select to authenticated using ((select public.has_role('admin', 'operations', 'rh')));
create policy "employees: création admin rh" on public.employees
  for insert to authenticated with check ((select public.has_role('admin', 'rh')));
create policy "employees: modification admin rh" on public.employees
  for update to authenticated
  using ((select public.has_role('admin', 'rh'))) with check ((select public.has_role('admin', 'rh')));

create policy "employee_documents: admin rh" on public.employee_documents
  for all to authenticated
  using ((select public.has_role('admin', 'rh'))) with check ((select public.has_role('admin', 'rh')));

-- Clients et sites ---------------------------------------------------------------
create policy "clients: lecture" on public.clients
  for select to authenticated using ((select public.has_role('admin', 'operations', 'rh')));
create policy "clients: création admin operations" on public.clients
  for insert to authenticated with check ((select public.has_role('admin', 'operations')));
create policy "clients: modification admin operations" on public.clients
  for update to authenticated
  using ((select public.has_role('admin', 'operations'))) with check ((select public.has_role('admin', 'operations')));

create policy "sites: lecture" on public.sites
  for select to authenticated using ((select public.has_role('admin', 'operations', 'rh')));
create policy "sites: création admin operations" on public.sites
  for insert to authenticated with check ((select public.has_role('admin', 'operations')));
create policy "sites: modification admin operations" on public.sites
  for update to authenticated
  using ((select public.has_role('admin', 'operations'))) with check ((select public.has_role('admin', 'operations')));

-- Équipes ------------------------------------------------------------------------
create policy "teams: lecture" on public.teams
  for select to authenticated using ((select public.has_role('admin', 'operations', 'rh')));
create policy "teams: création admin operations" on public.teams
  for insert to authenticated with check ((select public.has_role('admin', 'operations')));
create policy "teams: modification admin operations" on public.teams
  for update to authenticated
  using ((select public.has_role('admin', 'operations'))) with check ((select public.has_role('admin', 'operations')));

create policy "team_members: lecture" on public.team_members
  for select to authenticated using ((select public.has_role('admin', 'operations', 'rh')));
create policy "team_members: création admin operations" on public.team_members
  for insert to authenticated with check ((select public.has_role('admin', 'operations')));
create policy "team_members: modification admin operations" on public.team_members
  for update to authenticated
  using ((select public.has_role('admin', 'operations'))) with check ((select public.has_role('admin', 'operations')));

-- Affectations -------------------------------------------------------------------
create policy "assignments: lecture" on public.assignments
  for select to authenticated using ((select public.has_role('admin', 'operations', 'rh')));
create policy "assignments: création admin operations" on public.assignments
  for insert to authenticated with check ((select public.has_role('admin', 'operations')));
create policy "assignments: modification admin operations" on public.assignments
  for update to authenticated
  using ((select public.has_role('admin', 'operations'))) with check ((select public.has_role('admin', 'operations')));
-- Suppression seulement si l'affectation n'a pas commencé (erreur de saisie).
create policy "assignments: suppression si programmée" on public.assignments
  for delete to authenticated
  using ((select public.has_role('admin', 'operations')) and start_date > public.today_local());

-- Rapports de contrôle -----------------------------------------------------------
create policy "control_reports: lecture" on public.control_reports
  for select to authenticated using ((select public.has_role('admin', 'operations')));
create policy "control_reports: création" on public.control_reports
  for insert to authenticated
  with check ((select public.has_role('admin', 'operations')) and created_by = (select auth.uid()));
create policy "control_reports: modification" on public.control_reports
  for update to authenticated
  using ((select public.has_role('admin'))
         or ((select public.has_role('operations')) and created_by = (select auth.uid())))
  with check ((select public.has_role('admin'))
              or ((select public.has_role('operations')) and created_by = (select auth.uid())));
create policy "control_reports: suppression admin" on public.control_reports
  for delete to authenticated using ((select public.has_role('admin')));

-- Les agents d'un rapport suivent les droits du rapport parent.
create function public.can_edit_report(p_report_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.has_role('admin')
      or (public.has_role('operations') and exists (
            select 1 from public.control_reports
            where id = p_report_id and created_by = auth.uid()))
$$;
revoke execute on function public.can_edit_report(uuid) from public, anon;
grant execute on function public.can_edit_report(uuid) to authenticated;

create policy "control_report_agents: lecture" on public.control_report_agents
  for select to authenticated using ((select public.has_role('admin', 'operations')));
create policy "control_report_agents: création" on public.control_report_agents
  for insert to authenticated with check (public.can_edit_report(report_id));
create policy "control_report_agents: modification" on public.control_report_agents
  for update to authenticated
  using (public.can_edit_report(report_id)) with check (public.can_edit_report(report_id));
create policy "control_report_agents: suppression" on public.control_report_agents
  for delete to authenticated using (public.can_edit_report(report_id));

-- Incidents ----------------------------------------------------------------------
create policy "incidents: lecture" on public.incidents
  for select to authenticated using ((select public.has_role('admin', 'operations')));
create policy "incidents: création" on public.incidents
  for insert to authenticated with check ((select public.has_role('admin', 'operations')));
create policy "incidents: modification" on public.incidents
  for update to authenticated
  using ((select public.has_role('admin', 'operations'))) with check ((select public.has_role('admin', 'operations')));

create policy "incident_status_history: lecture" on public.incident_status_history
  for select to authenticated using ((select public.has_role('admin', 'operations')));

-- Journal d'activité -------------------------------------------------------------
create policy "audit_logs: lecture admin" on public.audit_logs
  for select to authenticated using ((select public.has_role('admin')));

-- Fonctions appelables par l'application -----------------------------------------
revoke execute on function public.create_assignments(uuid[], uuid, uuid, date, date, time, time, text) from public, anon;
revoke execute on function public.expected_agents(uuid, timestamptz) from public, anon;
revoke execute on function public.change_incident_status(uuid, public.incident_status, text) from public, anon;
revoke execute on function public.site_staffing(date) from public, anon;
grant execute on function public.create_assignments(uuid[], uuid, uuid, date, date, time, time, text) to authenticated;
grant execute on function public.expected_agents(uuid, timestamptz) to authenticated;
grant execute on function public.change_incident_status(uuid, public.incident_status, text) to authenticated;
grant execute on function public.site_staffing(date) to authenticated;
grant select on public.assignments_view to authenticated;
