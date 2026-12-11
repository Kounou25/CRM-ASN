import "server-only"

import { createClient } from "@/lib/supabase/server"
import { parseListParams } from "@/lib/list"

export const SITE_SORTS = ["name", "city", "status", "required_headcount"]

/** Effectif affecté par site à une date (par défaut aujourd'hui). */
export async function siteStaffing(date) {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc(
    "site_staffing",
    date ? { p_date: date } : {},
  )
  if (error) throw error
  return Object.fromEntries(
    data.map((row) => [row.site_id, Number(row.assigned_count)]),
  )
}

export async function listSites(params) {
  const list = parseListParams(params, {
    sortable: SITE_SORTS,
    defaultSort: "name",
    filters: ["client", "status", "region"],
  })
  const supabase = await createClient()
  let query = supabase
    .from("sites")
    .select(
      "id, name, city, region, required_headcount, service_start_time, service_end_time, status, client:clients(id, name)",
      { count: "exact" },
    )
  if (list.q) query = query.or(`name.ilike.%${list.q}%,city.ilike.%${list.q}%`)
  if (list.filters.client) query = query.eq("client_id", list.filters.client)
  if (list.filters.status) query = query.eq("status", list.filters.status)
  if (list.filters.region) query = query.eq("region", list.filters.region)

  const [{ data, count, error }, staffing] = await Promise.all([
    query
      .order(list.sort, { ascending: list.ascending })
      .range(list.from, list.to),
    siteStaffing(),
  ])
  if (error) throw error
  return {
    rows: data.map((s) => ({ ...s, assigned: staffing[s.id] ?? 0 })),
    total: count ?? 0,
    page: list.page,
  }
}

export async function getSiteDetail(id, { date, withOperations }) {
  const supabase = await createClient()
  const { data: site, error } = await supabase
    .from("sites")
    .select("*, client:clients(id, name, status)")
    .eq("id", id)
    .maybeSingle()
  if (error) throw error
  if (!site) return null

  const [assignments, staffing, reports, incidents] = await Promise.all([
    supabase
      .from("assignments_view")
      .select(
        "id, employee_id, first_name, last_name, matricule, team_name, start_date, end_date, start_time, end_time, status",
      )
      .eq("site_id", id)
      .order("start_date", { ascending: false })
      .limit(100),
    siteStaffing(date),
    withOperations
      ? supabase
          .from("control_reports")
          .select(
            "id, controlled_at, controller:employees!control_reports_controller_id_fkey(first_name, last_name), control_report_agents(presence)",
          )
          .eq("site_id", id)
          .order("controlled_at", { ascending: false })
          .limit(10)
      : { data: [] },
    withOperations
      ? supabase
          .from("incidents")
          .select("id, reference, title, severity, status, occurred_at")
          .eq("site_id", id)
          .order("occurred_at", { ascending: false })
          .limit(10)
      : { data: [] },
  ])

  // Agents affectés à la date choisie.
  const day = date
  const current = (assignments.data ?? []).filter(
    (a) => a.start_date <= day && (!a.end_date || a.end_date >= day),
  )

  return {
    ...site,
    assigned: staffing[id] ?? 0,
    current,
    assignments: assignments.data ?? [],
    reports: reports.data ?? [],
    incidents: incidents.data ?? [],
  }
}

export async function siteOptions({ activeOnly = true } = {}) {
  const supabase = await createClient()
  let query = supabase
    .from("sites")
    .select(
      "id, name, client_id, client:clients(name), service_start_time, service_end_time",
    )
    .order("name")
  if (activeOnly) query = query.eq("status", "actif")
  const { data, error } = await query
  if (error) throw error
  return data.map((s) => ({
    value: s.id,
    label: `${s.name} (${s.client?.name ?? "—"})`,
    name: s.name,
    client_id: s.client_id,
    client_name: s.client?.name,
    start_time: s.service_start_time?.slice(0, 5) ?? "",
    end_time: s.service_end_time?.slice(0, 5) ?? "",
  }))
}
