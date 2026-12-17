import "server-only"

import { createClient } from "@/lib/supabase/server"
import { listFolder, parseListParams } from "@/lib/list"

const DATE = /^\d{4}-\d{2}-\d{2}$/

/** `client` : client Supabase à utiliser (API par jeton) ; par défaut, la session cookie. */
export async function listReports(params, client) {
  const list = parseListParams(params, {
    sortable: ["controlled_at"],
    defaultSort: "controlled_at",
    filters: ["site", "controleur"],
  })
  const supabase = client ?? (await createClient())
  let query = supabase
    .from("control_reports")
    .select(
      "id, controlled_at, notes, site:sites(id, name), controller:employees!control_reports_controller_id_fkey(id, first_name, last_name), control_report_agents(presence)",
      { count: "exact" },
    )
  if (list.filters.site) query = query.eq("site_id", list.filters.site)
  if (list.filters.controleur)
    query = query.eq("controller_id", list.filters.controleur)
  if (DATE.test(params.du ?? ""))
    query = query.gte("controlled_at", `${params.du}T00:00:00+01:00`)
  if (DATE.test(params.au ?? ""))
    query = query.lte("controlled_at", `${params.au}T23:59:59+01:00`)

  const { data, count, error } = await query
    .order("controlled_at", { ascending: params.dir === "asc" })
    .range(list.from, list.to)
  if (error) throw error
  return {
    rows: data.map((r) => {
      const counts = { present: 0, absent: 0, en_retard: 0 }
      r.control_report_agents.forEach((a) => (counts[a.presence] += 1))
      return { ...r, expected: r.control_report_agents.length, ...counts }
    }),
    total: count ?? 0,
    page: list.page,
  }
}

export async function getReport(id, client) {
  const supabase = client ?? (await createClient())
  const { data: report, error } = await supabase
    .from("control_reports")
    .select(
      "*, site:sites(id, name, client:clients(id, name)), controller:employees!control_reports_controller_id_fkey(id, first_name, last_name, matricule), agents:control_report_agents(id, employee_id, assignment_id, presence, remark, employee:employees(id, matricule, first_name, last_name))",
    )
    .eq("id", id)
    .maybeSingle()
  if (error) throw error
  if (!report) return null
  const photos = await listFolder(supabase, "control-report-photos", id)
  return { ...report, photos }
}
