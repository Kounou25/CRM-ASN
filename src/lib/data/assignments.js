import "server-only"

import { createClient } from "@/lib/supabase/server"
import { parseListParams } from "@/lib/list"

export const ASSIGNMENT_VIEWS = [
  "en_cours",
  "programmee",
  "terminee",
  "toutes",
  "non_affectes",
]
const DATE = /^\d{4}-\d{2}-\d{2}$/

export async function listAssignments(params) {
  const list = parseListParams(params, {
    sortable: ["start_date", "end_date", "last_name", "site_name"],
    defaultSort: "start_date",
    filters: ["site", "client", "agent", "team"],
  })
  const view = ASSIGNMENT_VIEWS.includes(params.vue) ? params.vue : "en_cours"
  const supabase = await createClient()
  let query = supabase
    .from("assignments_view")
    .select(
      "id, employee_id, first_name, last_name, matricule, site_id, site_name, client_id, client_name, team_id, team_name, start_date, end_date, start_time, end_time, notes, status",
      { count: "exact" },
    )

  if (view !== "toutes") query = query.eq("status", view)
  if (list.q) {
    query = query.or(
      `last_name.ilike.%${list.q}%,first_name.ilike.%${list.q}%,matricule.ilike.%${list.q}%,site_name.ilike.%${list.q}%`,
    )
  }
  if (list.filters.site) query = query.eq("site_id", list.filters.site)
  if (list.filters.client) query = query.eq("client_id", list.filters.client)
  if (list.filters.agent) query = query.eq("employee_id", list.filters.agent)
  if (list.filters.team) query = query.eq("team_id", list.filters.team)
  // Période : affectations qui recoupent l'intervalle [du, au].
  if (DATE.test(params.du ?? "")) query = query.gte("period_end", params.du)
  if (DATE.test(params.au ?? "")) query = query.lte("start_date", params.au)

  const ascending = params.dir ? params.dir !== "desc" : view === "programmee"
  const { data, count, error } = await query
    .order(list.sort, { ascending: params.sort ? list.ascending : ascending })
    .order("last_name")
    .range(list.from, list.to)
  if (error) throw error
  return { rows: data, total: count ?? 0, page: list.page, view }
}

/** Employés actifs sans affectation en cours aujourd'hui. */
export async function unassignedEmployees() {
  const supabase = await createClient()
  const [{ data: employees, error }, { data: current }] = await Promise.all([
    supabase
      .from("employees")
      .select("id, matricule, first_name, last_name, job_function, phone")
      .eq("status", "actif")
      .order("last_name"),
    supabase
      .from("assignments_view")
      .select("employee_id")
      .eq("status", "en_cours"),
  ])
  if (error) throw error
  const busy = new Set((current ?? []).map((a) => a.employee_id))
  return employees.filter((e) => !busy.has(e.id))
}

export async function getAssignment(id) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("assignments_view")
    .select("*")
    .eq("id", id)
    .maybeSingle()
  if (error) throw error
  return data
}
