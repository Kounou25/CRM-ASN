-- =============================================================================
-- ASN Admin : compléments pour l'application (filtres de période, tableau de bord)
-- =============================================================================

-- Fin de période exploitable dans les filtres (date de fin vide = sans fin).
create or replace view public.assignments_view with (security_invoker = true) as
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
  t.name as team_name,
  coalesce(a.end_date, 'infinity'::date) as period_end
from public.assignments a
join public.employees e on e.id = a.employee_id
join public.sites s on s.id = a.site_id
join public.clients c on c.id = s.client_id
left join public.teams t on t.id = a.team_id;

grant select on public.assignments_view to authenticated;
