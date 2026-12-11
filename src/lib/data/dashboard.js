import "server-only"

import { unassignedEmployees } from "@/lib/data/assignments"
import { siteStaffing } from "@/lib/data/sites"
import { todayLocal } from "@/lib/format"
import { createClient } from "@/lib/supabase/server"

const OPEN_INCIDENTS = ["nouveau", "en_cours"]
const SEVERITIES = ["critique", "eleve", "moyen", "faible"]
const MONTHS = 12
// Niger : UTC+1 toute l'année, sans heure d'été.
const OFFSET_MS = 60 * 60 * 1000
const PAGE = 1000

function addDays(isoDate, days) {
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** « 2026-12 » pour un horodatage, à l'heure du Niger. */
function monthOf(timestamp) {
  return new Date(Date.parse(timestamp) + OFFSET_MS).toISOString().slice(0, 7)
}

/** Les `count` derniers mois, du plus ancien au mois en cours. */
function lastMonths(today, count) {
  const [year, month] = today.split("-").map(Number)
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(Date.UTC(year, month - 1 - (count - 1 - i), 1))
    return date.toISOString().slice(0, 7)
  })
}

function monthLabels(keys) {
  const short = new Intl.DateTimeFormat("fr-FR", {
    month: "short",
    timeZone: "UTC",
  })
  const long = new Intl.DateTimeFormat("fr-FR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })
  return keys.map((key) => {
    const date = new Date(`${key}-15T00:00:00Z`)
    return {
      key,
      label: short.format(date).replace(".", ""),
      title: long.format(date),
    }
  })
}

function countBy(keys, items, keyOf) {
  const counts = Object.fromEntries(keys.map((k) => [k, 0]))
  for (const item of items) {
    const key = keyOf(item)
    if (key in counts) counts[key] += 1
  }
  return keys.map((k) => counts[k])
}

async function count(query) {
  const { count: value, error } = await query
  if (error) throw error
  return value ?? 0
}

/** Toutes les lignes d'une requête, par pages de 1 000 (limite de l'API). */
async function fetchAll(build) {
  const rows = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await build().range(from, from + PAGE - 1)
    if (error) throw error
    rows.push(...data)
    if (data.length < PAGE) return rows
  }
}

function rate(part, total) {
  return total > 0 ? Math.round((part / total) * 100) : null
}

/**
 * Données du tableau de bord : indicateurs utiles à la décision, alertes et
 * tendances sur 12 mois, calculés sur les données réelles. Les blocs
 * incidents, contrôles et devis ne sont chargés que pour les rôles qui y ont
 * accès (le RLS les refuserait de toute façon).
 */
export async function getDashboard(role) {
  const supabase = await createClient()
  const today = todayLocal()
  const operations = role === "admin" || role === "operations"
  const head = { count: "exact", head: true }
  const months = lastMonths(today, MONTHS)
  const since = `${months[0]}-01T00:00:00+01:00`

  const [employeesActive, sites, staffing, unassigned, endingSoon] =
    await Promise.all([
      count(
        supabase.from("employees").select("id", head).eq("status", "actif"),
      ),
      supabase
        .from("sites")
        .select("id, name, required_headcount, client:clients(name)")
        .eq("status", "actif")
        .order("name"),
      siteStaffing(today),
      unassignedEmployees(),
      supabase
        .from("assignments_view")
        .select("id, first_name, last_name, site_name, end_date")
        .eq("status", "en_cours")
        .gte("end_date", today)
        .lte("end_date", addDays(today, 7))
        .order("end_date")
        .limit(10),
    ])
  for (const result of [sites, endingSoon]) {
    if (result.error) throw result.error
  }

  const coverage = sites.data.map((s) => {
    const assigned = staffing[s.id] ?? 0
    return {
      id: s.id,
      name: s.name,
      client: s.client?.name ?? null,
      required: s.required_headcount,
      assigned,
      gap: Math.max(0, s.required_headcount - assigned),
    }
  })
  const required = coverage.reduce((sum, s) => sum + s.required, 0)
  const filled = coverage.reduce(
    (sum, s) => sum + Math.min(s.assigned, s.required),
    0,
  )
  const understaffed = coverage
    .filter((s) => s.gap > 0)
    .sort((a, b) => b.gap - a.gap || a.name.localeCompare(b.name, "fr"))

  const data = {
    months: monthLabels(months),
    kpis: {
      coverageRate: rate(filled, required),
      filled,
      required,
      employeesActive,
      available: unassigned.length,
      understaffedSites: understaffed.length,
      activeSites: coverage.length,
      endingSoon: endingSoon.data.length,
    },
    alerts: {
      understaffed,
      unassigned,
      endingSoon: endingSoon.data,
      seriousIncidents: [],
    },
    // Sites les moins bien couverts d'abord.
    coverage: [...coverage]
      .sort(
        (a, b) =>
          a.assigned / Math.max(1, a.required) -
            b.assigned / Math.max(1, b.required) ||
          b.gap - a.gap ||
          a.name.localeCompare(b.name, "fr"),
      )
      .slice(0, 10),
    operations: null,
  }

  if (!operations) return data

  const [incidents, reports, presence, quotes, serious] = await Promise.all([
    fetchAll(() =>
      supabase
        .from("incidents")
        .select("id, occurred_at, severity, status")
        .gte("occurred_at", since)
        .order("id"),
    ),
    fetchAll(() =>
      supabase
        .from("control_reports")
        .select("id, controlled_at")
        .gte("controlled_at", since)
        .order("id"),
    ),
    fetchAll(() =>
      supabase
        .from("control_report_agents")
        .select("id, presence, report:control_reports!inner(controlled_at)")
        .gte("report.controlled_at", since)
        .order("id"),
    ),
    fetchAll(() =>
      supabase
        .from("quotes")
        .select("id, status, total, issue_date, decided_at")
        .or(`issue_date.gte.${months[0]}-01,status.eq.envoye`)
        .order("id"),
    ),
    supabase
      .from("incidents")
      .select("id, reference, title, severity, site:sites(name)")
      .in("status", OPEN_INCIDENTS)
      .in("severity", ["eleve", "critique"])
      .order("occurred_at", { ascending: false })
      .limit(5),
  ])
  if (serious.error) throw serious.error
  data.alerts.seriousIncidents = serious.data

  // Incidents encore ouverts, quelle que soit leur date.
  const { data: open, error: openError } = await supabase
    .from("incidents")
    .select("severity")
    .in("status", OPEN_INCIDENTS)
  if (openError) throw openError
  const openBySeverity = SEVERITIES.map((severity) => ({
    severity,
    count: open.filter((i) => i.severity === severity).length,
  }))

  // Présence constatée lors des contrôles.
  const presenceByMonth = months.map((month) => {
    const rows = presence.filter(
      (p) => monthOf(p.report.controlled_at) === month,
    )
    return rate(
      rows.filter((p) => p.presence === "present").length,
      rows.length,
    )
  })
  const last30 = Date.parse(`${addDays(today, -30)}T00:00:00+01:00`)
  const recent = presence.filter(
    (p) => Date.parse(p.report.controlled_at) >= last30,
  )

  // Devis : en attente de réponse, taux d'acceptation, montants acceptés.
  const pending = quotes.filter((q) => q.status === "envoye")
  const decided = quotes.filter(
    (q) =>
      ["accepte", "refuse", "expire"].includes(q.status) &&
      q.issue_date >= `${months[0]}-01`,
  )
  const accepted = decided.filter((q) => q.status === "accepte")
  const acceptedByMonth = months.map((month) =>
    accepted
      .filter((q) => (q.decided_at ? monthOf(q.decided_at) : "") === month)
      .reduce((sum, q) => sum + Number(q.total), 0),
  )

  data.kpis.openIncidents = open.length
  data.kpis.seriousOpen = open.filter((i) =>
    ["eleve", "critique"].includes(i.severity),
  ).length
  data.kpis.presenceRate = rate(
    recent.filter((p) => p.presence === "present").length,
    recent.length,
  )
  data.kpis.presenceChecks = recent.length
  data.kpis.pendingQuotes = pending.length
  data.kpis.pendingAmount = pending.reduce((sum, q) => sum + Number(q.total), 0)
  data.kpis.acceptanceRate = rate(accepted.length, decided.length)
  data.kpis.decidedQuotes = decided.length

  data.operations = {
    activity: {
      incidents: countBy(months, incidents, (i) => monthOf(i.occurred_at)),
      reports: countBy(months, reports, (r) => monthOf(r.controlled_at)),
    },
    presenceByMonth,
    openBySeverity,
    acceptedByMonth,
  }
  return data
}
