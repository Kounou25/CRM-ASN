import "server-only"

import { createClient } from "@/lib/supabase/server"
import { parseListParams } from "@/lib/list"

export const USER_SORTS = ["full_name", "email", "role", "created_at"]

/** Comptes de connexion (lecture réservée à l'administrateur par le RLS). */
export async function listUsers(params) {
  const list = parseListParams(params, {
    sortable: USER_SORTS,
    defaultSort: "full_name",
    filters: ["role", "status"],
  })
  const supabase = await createClient()
  let query = supabase
    .from("profiles")
    .select(
      "id, full_name, email, role, is_active, employee_id, created_at, employees(id, matricule, first_name, last_name)",
      { count: "exact" },
    )
  if (list.q)
    query = query.or(`full_name.ilike.%${list.q}%,email.ilike.%${list.q}%`)
  if (list.filters.role) query = query.eq("role", list.filters.role)
  if (list.filters.status === "actif") query = query.eq("is_active", true)
  if (list.filters.status === "desactive") query = query.eq("is_active", false)

  const { data, count, error } = await query
    .order(list.sort, { ascending: list.ascending })
    .order("id")
    .range(list.from, list.to)
  if (error) throw error
  return { rows: data, total: count ?? 0, page: list.page }
}

/**
 * Employés pouvant être liés à un compte : actifs et pas déjà liés
 * à un autre compte (`currentId` reste proposé pour le compte modifié).
 */
export async function linkableEmployees(currentId = null) {
  const supabase = await createClient()
  const [{ data: employees, error }, { data: linked, error: linkedError }] =
    await Promise.all([
      supabase
        .from("employees")
        .select("id, matricule, first_name, last_name")
        .eq("status", "actif")
        .order("last_name")
        .order("first_name"),
      supabase
        .from("profiles")
        .select("employee_id")
        .not("employee_id", "is", null),
    ])
  if (error) throw error
  if (linkedError) throw linkedError
  const taken = new Set(
    linked.map((p) => p.employee_id).filter((id) => id !== currentId),
  )
  return employees
    .filter((e) => !taken.has(e.id))
    .map((e) => ({
      value: e.id,
      label: `${e.last_name} ${e.first_name} (${e.matricule})`,
    }))
}
