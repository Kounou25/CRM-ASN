import "server-only"

import { createClient } from "@/lib/supabase/server"
import { parseListParams } from "@/lib/list"

export const LETTER_SORTS = ["letter_date", "reference"]

export async function listLetters(params) {
  const list = parseListParams(params, {
    sortable: LETTER_SORTS,
    defaultSort: "letter_date",
    filters: ["client"],
  })
  const ascending = params.dir ? params.dir !== "desc" : false
  const supabase = await createClient()
  let query = supabase
    .from("letters")
    .select("id, reference, subject, recipient_name, letter_date", {
      count: "exact",
    })
  if (list.q)
    query = query.or(
      `reference.ilike.%${list.q}%,subject.ilike.%${list.q}%,recipient_name.ilike.%${list.q}%`,
    )
  if (list.filters.client) query = query.eq("client_id", list.filters.client)

  const { data, count, error } = await query
    .order(list.sort, { ascending })
    .order("reference", { ascending: false })
    .range(list.from, list.to)
  if (error) throw error
  return { rows: data, total: count ?? 0, page: list.page }
}

export async function getLetter(id) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("letters")
    .select("*, client:clients(id, name)")
    .eq("id", id)
    .maybeSingle()
  if (error) throw error
  return data
}

/** Courriers récents proposés en pièce jointe d'un mail. */
export async function letterOptions() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("letters")
    .select("id, reference, subject")
    .order("letter_date", { ascending: false })
    .order("reference", { ascending: false })
    .limit(100)
  if (error) throw error
  return data.map((l) => ({
    value: l.id,
    label: `${l.reference} · ${l.subject}`,
  }))
}
