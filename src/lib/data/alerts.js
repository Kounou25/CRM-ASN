import "server-only"

import { ALERT_FIELDS } from "@/config/alerts"
import { OPEN_ALERT_STATUSES } from "@/config/labels"
import { createClient } from "@/lib/supabase/server"
import { parseListParams } from "@/lib/list"

const DATE = /^\d{4}-\d{2}-\d{2}$/

/** Alertes à traiter, les plus récentes d'abord (carte en direct). */
export async function openAlerts() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("alerts")
    .select(ALERT_FIELDS)
    .in("status", OPEN_ALERT_STATUSES)
    .order("triggered_at", { ascending: false })
  if (error) throw error
  return data
}

/** Historique paginé de toutes les alertes. */
export async function listAlerts(params) {
  const list = parseListParams(params, {
    sortable: ["triggered_at", "reference", "status"],
    defaultSort: "triggered_at",
    filters: ["status", "client"],
  })
  const supabase = await createClient()
  let query = supabase.from("alerts").select(ALERT_FIELDS, { count: "exact" })
  if (list.q) query = query.ilike("reference", `%${list.q}%`)
  if (list.filters.status) query = query.eq("status", list.filters.status)
  if (list.filters.client) query = query.eq("client_id", list.filters.client)
  if (DATE.test(params.du ?? ""))
    query = query.gte("triggered_at", `${params.du}T00:00:00+01:00`)
  if (DATE.test(params.au ?? ""))
    query = query.lte("triggered_at", `${params.au}T23:59:59+01:00`)

  const { data, count, error } = await query
    .order(list.sort, { ascending: params.dir === "asc" })
    .order("id")
    .range(list.from, list.to)
  if (error) throw error
  return { rows: data, total: count ?? 0, page: list.page }
}

export async function getAlert(id) {
  const supabase = await createClient()
  const { data: alert, error } = await supabase
    .from("alerts")
    .select(ALERT_FIELDS)
    .eq("id", id)
    .maybeSingle()
  if (error) throw error
  if (!alert) return null

  const [history, authors] = await Promise.all([
    supabase
      .from("alert_status_history")
      .select("id, from_status, to_status, comment, changed_by, changed_at")
      .eq("alert_id", id)
      .order("changed_at", { ascending: true }),
    // Noms des utilisateurs (lisibles par l'admin ; sinon le nom reste masqué).
    supabase.from("profiles").select("id, full_name"),
  ])
  if (history.error) throw history.error
  const names = Object.fromEntries(
    (authors.data ?? []).map((p) => [p.id, p.full_name]),
  )
  return {
    ...alert,
    history: history.data.map((h) => ({
      ...h,
      author: names[h.changed_by] ?? null,
    })),
  }
}

/**
 * Compte mobile d'un client, ou null s'il n'en a pas. `undefined` si la lecture
 * échoue : la fiche client reste consultable, sans ce bloc.
 */
export async function getClientAccount(clientId) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("client_accounts")
    .select("user_id, email, is_active, created_at")
    .eq("client_id", clientId)
    .maybeSingle()
  if (error) {
    console.error(error)
    return undefined
  }
  return data
}
