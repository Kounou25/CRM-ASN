import "server-only"

import { createClient } from "@/lib/supabase/server"
import { parseListParams } from "@/lib/list"

export const QUOTE_SORTS = ["issue_date", "reference", "total", "valid_until"]

export async function listQuotes(params) {
  const list = parseListParams(params, {
    sortable: QUOTE_SORTS,
    defaultSort: "issue_date",
    filters: ["status", "client"],
  })
  const ascending = params.dir ? params.dir !== "desc" : false
  const supabase = await createClient()
  let query = supabase
    .from("quotes")
    .select(
      "id, reference, title, client_name, issue_date, valid_until, status, total",
      { count: "exact" },
    )
  if (list.q)
    query = query.or(
      `reference.ilike.%${list.q}%,title.ilike.%${list.q}%,client_name.ilike.%${list.q}%`,
    )
  if (list.filters.status) query = query.eq("status", list.filters.status)
  if (list.filters.client) query = query.eq("client_id", list.filters.client)

  const { data, count, error } = await query
    .order(list.sort, { ascending })
    .order("reference", { ascending: false })
    .range(list.from, list.to)
  if (error) throw error
  return { rows: data, total: count ?? 0, page: list.page }
}

export async function getQuote(id) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("quotes")
    .select(
      "*, client:clients(id, name), lines:quote_lines(id, position, description, quantity, unit, unit_price, line_total)",
    )
    .eq("id", id)
    .order("position", { referencedTable: "quote_lines" })
    .maybeSingle()
  if (error) throw error
  return data
}

/** Devis d'un client, pour sa fiche. */
export async function clientQuotes(clientId) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("quotes")
    .select("id, reference, title, issue_date, status, total")
    .eq("client_id", clientId)
    .order("issue_date", { ascending: false })
    .limit(20)
  if (error) throw error
  return data
}

/** Clients proposés sur un devis, avec les coordonnées à reprendre. */
export async function quoteClientOptions() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("clients")
    .select("id, name, contact_name, phone, email, address, city, region")
    .eq("status", "actif")
    .order("name")
  if (error) throw error
  return data.map((c) => ({
    value: c.id,
    label: c.name,
    contact: c.contact_name ?? "",
    phone: c.phone ?? "",
    email: c.email ?? "",
    address: [c.address, [c.city, c.region].filter(Boolean).join(", ")]
      .filter(Boolean)
      .join("\n"),
  }))
}

/** Devis récents proposés en pièce jointe d'un mail. */
export async function quoteOptions() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("quotes")
    .select("id, reference, title, client_name")
    .order("issue_date", { ascending: false })
    .order("reference", { ascending: false })
    .limit(100)
  if (error) throw error
  return data.map((q) => ({
    value: q.id,
    label: `${q.reference} · ${q.title} (${q.client_name})`,
  }))
}
