import "server-only"

import { createClient } from "@/lib/supabase/server"
import { parseListParams } from "@/lib/list"

export async function listTeams(params) {
  const list = parseListParams(params, {
    sortable: ["name", "status"],
    defaultSort: "name",
    filters: ["status"],
  })
  const supabase = await createClient()
  let query = supabase
    .from("teams")
    .select(
      "id, name, description, status, leader:employees!teams_leader_id_fkey(id, first_name, last_name), team_members(left_on)",
      {
        count: "exact",
      },
    )
  if (list.q) query = query.ilike("name", `%${list.q}%`)
  if (list.filters.status) query = query.eq("status", list.filters.status)
  const { data, count, error } = await query
    .order(list.sort, { ascending: list.ascending })
    .range(list.from, list.to)
  if (error) throw error
  return {
    rows: data.map((t) => ({
      ...t,
      member_count: t.team_members.filter((m) => !m.left_on).length,
    })),
    total: count ?? 0,
    page: list.page,
  }
}

export async function getTeam(id) {
  const supabase = await createClient()
  const { data: team, error } = await supabase
    .from("teams")
    .select(
      "*, leader:employees!teams_leader_id_fkey(id, first_name, last_name, matricule)",
    )
    .eq("id", id)
    .maybeSingle()
  if (error) throw error
  if (!team) return null
  const { data: members } = await supabase
    .from("team_members")
    .select(
      "id, joined_on, left_on, employee:employees(id, matricule, first_name, last_name, job_function, phone, status)",
    )
    .eq("team_id", id)
    .order("joined_on", { ascending: false })
  return {
    ...team,
    members: (members ?? []).filter((m) => !m.left_on),
    former: (members ?? []).filter((m) => m.left_on),
  }
}

/** Employés actifs sans équipe active (candidats à l'ajout). */
export async function availableEmployees() {
  const supabase = await createClient()
  const [{ data: employees }, { data: busy }] = await Promise.all([
    supabase
      .from("employees")
      .select("id, matricule, first_name, last_name")
      .eq("status", "actif")
      .order("last_name"),
    supabase.from("team_members").select("employee_id").is("left_on", null),
  ])
  const taken = new Set((busy ?? []).map((m) => m.employee_id))
  return (employees ?? [])
    .filter((e) => !taken.has(e.id))
    .map((e) => ({
      value: e.id,
      label: `${e.last_name} ${e.first_name} (${e.matricule})`,
    }))
}

export async function teamOptions({ activeOnly = true } = {}) {
  const supabase = await createClient()
  let query = supabase.from("teams").select("id, name").order("name")
  if (activeOnly) query = query.eq("status", "actif")
  const { data, error } = await query
  if (error) throw error
  return data.map((t) => ({ value: t.id, label: t.name }))
}
