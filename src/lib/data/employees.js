import "server-only"

import { createClient } from "@/lib/supabase/server"
import { parseListParams, signedUrls } from "@/lib/list"

export const EMPLOYEE_SORTS = ["last_name", "matricule", "hire_date", "status"]

export async function listEmployees(params) {
  const list = parseListParams(params, {
    sortable: EMPLOYEE_SORTS,
    defaultSort: "last_name",
    filters: ["status", "fonction"],
  })
  const supabase = await createClient()
  let query = supabase
    .from("employees")
    .select(
      "id, matricule, first_name, last_name, phone, job_function, hire_date, status, photo_path",
      {
        count: "exact",
      },
    )

  if (list.q) {
    query = query.or(
      `matricule.ilike.%${list.q}%,last_name.ilike.%${list.q}%,first_name.ilike.%${list.q}%`,
    )
  }
  if (list.filters.status) query = query.eq("status", list.filters.status)
  else query = query.neq("status", "archive")
  if (list.filters.fonction)
    query = query.eq("job_function", list.filters.fonction)

  query = query.order(list.sort, { ascending: list.ascending })
  if (list.sort === "last_name") query = query.order("first_name")

  const { data, count, error } = await query.range(list.from, list.to)
  if (error) throw error

  const photos = await signedUrls(
    supabase,
    "employee-photos",
    data.map((e) => e.photo_path),
  )
  return {
    rows: data.map((e) => ({ ...e, photo_url: photos[e.photo_path] ?? null })),
    total: count ?? 0,
    page: list.page,
  }
}

export async function getEmployee(id) {
  const supabase = await createClient()
  const { data: employee, error } = await supabase
    .from("employees")
    .select("*")
    .eq("id", id)
    .maybeSingle()
  if (error) throw error
  if (!employee) return null

  const [team, assignments, documents, photo] = await Promise.all([
    supabase
      .from("team_members")
      .select("joined_on, team:teams(id, name)")
      .eq("employee_id", id)
      .is("left_on", null)
      .maybeSingle(),
    supabase
      .from("assignments_view")
      .select(
        "id, site_id, site_name, client_name, start_date, end_date, start_time, end_time, status",
      )
      .eq("employee_id", id)
      .order("start_date", { ascending: false }),
    // Les documents ne sont lisibles que par l'admin et le RH (RLS).
    supabase
      .from("employee_documents")
      .select("id, title, doc_type, file_path, file_size, created_at")
      .eq("employee_id", id)
      .order("created_at", { ascending: false }),
    signedUrls(supabase, "employee-photos", [employee.photo_path]),
  ])

  const docUrls = await signedUrls(
    supabase,
    "employee-documents",
    (documents.data ?? []).map((d) => d.file_path),
  )

  return {
    ...employee,
    photo_url: photo[employee.photo_path] ?? null,
    team: team.data?.team ?? null,
    assignments: assignments.data ?? [],
    documents: (documents.data ?? []).map((d) => ({
      ...d,
      url: docUrls[d.file_path],
    })),
  }
}

/** Employés pour les listes déroulantes. */
export async function employeeOptions({ activeOnly = true } = {}) {
  const supabase = await createClient()
  let query = supabase
    .from("employees")
    .select("id, matricule, first_name, last_name, job_function, status")
    .order("last_name")
    .order("first_name")
  query = activeOnly
    ? query.eq("status", "actif")
    : query.neq("status", "archive")
  const { data, error } = await query
  if (error) throw error
  return data.map((e) => ({
    value: e.id,
    label: `${e.last_name} ${e.first_name} (${e.matricule})`,
    job_function: e.job_function,
  }))
}
