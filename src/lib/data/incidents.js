import "server-only"

import { createClient } from "@/lib/supabase/server"
import { listFolder, parseListParams } from "@/lib/list"

const DATE = /^\d{4}-\d{2}-\d{2}$/

/** `client` : client Supabase à utiliser (API par jeton) ; par défaut, la session cookie. */
export async function listIncidents(params, client) {
  const list = parseListParams(params, {
    sortable: ["occurred_at", "reference", "severity", "status"],
    defaultSort: "occurred_at",
    filters: ["status", "severity", "category", "site"],
  })
  const supabase = client ?? (await createClient())
  let query = supabase
    .from("incidents")
    .select(
      "id, reference, title, category, severity, status, occurred_at, site:sites(id, name)",
      {
        count: "exact",
      },
    )
  if (list.q)
    query = query.or(`reference.ilike.%${list.q}%,title.ilike.%${list.q}%`)
  if (list.filters.status === "ouverts")
    query = query.in("status", ["nouveau", "en_cours"])
  else if (list.filters.status) query = query.eq("status", list.filters.status)
  if (list.filters.severity) query = query.eq("severity", list.filters.severity)
  if (list.filters.category) query = query.eq("category", list.filters.category)
  if (list.filters.site) query = query.eq("site_id", list.filters.site)
  if (DATE.test(params.du ?? ""))
    query = query.gte("occurred_at", `${params.du}T00:00:00+01:00`)
  if (DATE.test(params.au ?? ""))
    query = query.lte("occurred_at", `${params.au}T23:59:59+01:00`)

  const ascending = params.dir ? params.dir === "asc" : false
  const { data, count, error } = await query
    .order(list.sort, { ascending: params.sort ? list.ascending : ascending })
    .range(list.from, list.to)
  if (error) throw error
  return { rows: data, total: count ?? 0, page: list.page }
}

export async function getIncident(id, client) {
  const supabase = client ?? (await createClient())
  const { data: incident, error } = await supabase
    .from("incidents")
    .select(
      "*, site:sites(id, name, client:clients(id, name)), reporter:employees!incidents_reporter_employee_id_fkey(id, first_name, last_name, matricule)",
    )
    .eq("id", id)
    .maybeSingle()
  if (error) throw error
  if (!incident) return null

  const [history, photos, authors] = await Promise.all([
    supabase
      .from("incident_status_history")
      .select("id, from_status, to_status, comment, changed_by, changed_at")
      .eq("incident_id", id)
      .order("changed_at", { ascending: true }),
    listFolder(supabase, "incident-photos", id),
    // Noms des utilisateurs (lisibles par l'admin ; sinon le nom reste masqué).
    supabase.from("profiles").select("id, full_name"),
  ])
  const names = Object.fromEntries(
    (authors.data ?? []).map((p) => [p.id, p.full_name]),
  )
  return {
    ...incident,
    created_by_name: names[incident.created_by] ?? null,
    history: (history.data ?? []).map((h) => ({
      ...h,
      author: names[h.changed_by] ?? null,
    })),
    photos,
  }
}
