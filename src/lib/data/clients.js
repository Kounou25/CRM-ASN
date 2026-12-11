import "server-only"

import { createClient } from "@/lib/supabase/server"
import { parseListParams } from "@/lib/list"

export const CLIENT_SORTS = ["name", "city", "status", "created_at"]

export async function listClients(params) {
  const list = parseListParams(params, {
    sortable: CLIENT_SORTS,
    defaultSort: "name",
    filters: ["type", "status", "region"],
  })
  const supabase = await createClient()
  let query = supabase
    .from("clients")
    .select(
      "id, client_type, name, contact_name, phone, city, region, status, sites(count)",
      {
        count: "exact",
      },
    )
  if (list.q)
    query = query.or(`name.ilike.%${list.q}%,contact_name.ilike.%${list.q}%`)
  if (list.filters.type) query = query.eq("client_type", list.filters.type)
  if (list.filters.status) query = query.eq("status", list.filters.status)
  if (list.filters.region) query = query.eq("region", list.filters.region)

  const { data, count, error } = await query
    .order(list.sort, { ascending: list.ascending })
    .range(list.from, list.to)
  if (error) throw error
  return {
    rows: data.map((c) => ({ ...c, site_count: c.sites?.[0]?.count ?? 0 })),
    total: count ?? 0,
    page: list.page,
  }
}

export async function getClientDetail(id) {
  const supabase = await createClient()
  const { data: client, error } = await supabase
    .from("clients")
    .select("*")
    .eq("id", id)
    .maybeSingle()
  if (error) throw error
  if (!client) return null

  const { data: sites } = await supabase
    .from("sites")
    .select("id, name, city, required_headcount, status, created_at")
    .eq("client_id", id)
    .order("name")

  const siteIds = (sites ?? []).map((s) => s.id)
  const { data: assignments } = siteIds.length
    ? await supabase
        .from("assignments_view")
        .select(
          "id, site_id, site_name, employee_id, first_name, last_name, matricule, start_date, end_date, start_time, end_time, status",
        )
        .in("site_id", siteIds)
        .order("start_date", { ascending: false })
        .limit(50)
    : { data: [] }

  return { ...client, sites: sites ?? [], assignments: assignments ?? [] }
}

export async function clientOptions({ activeOnly = true } = {}) {
  const supabase = await createClient()
  let query = supabase.from("clients").select("id, name").order("name")
  if (activeOnly) query = query.eq("status", "actif")
  const { data, error } = await query
  if (error) throw error
  return data.map((c) => ({ value: c.id, label: c.name }))
}
