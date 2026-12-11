/** Mise en forme des dates, heures et noms (fuseau du Niger). */

const TIME_ZONE = "Africa/Niamey"

export function formatDate(value) {
  if (!value) return "—"
  // Les dates SQL (AAAA-MM-JJ) sont affichées telles quelles, sans fuseau.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split("-")
    return `${d}/${m}/${y}`
  }
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "short",
    timeZone: TIME_ZONE,
  }).format(new Date(value))
}

export function formatDateTime(value) {
  if (!value) return "—"
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: TIME_ZONE,
  }).format(new Date(value))
}

/** "18:00:00" → "18:00". */
export function formatTime(value) {
  return value ? value.slice(0, 5) : "—"
}

export function formatTimeRange(start, end) {
  if (!start || !end) return "—"
  const s = formatTime(start)
  const e = formatTime(end)
  if (s === e) return `${s} - ${e} (24 h)`
  return s > e ? `${s} - ${e} (nuit)` : `${s} - ${e}`
}

export function fullName(person) {
  if (!person) return "—"
  return `${person.first_name} ${person.last_name}`
}

/** Valeur AAAA-MM-JJTHH:MM pour un champ datetime-local, à l'heure du Niger. */
export function toLocalInputValue(value) {
  const date = value ? new Date(value) : new Date()
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date)
  return parts.replace(" ", "T")
}

/** Date du jour au Niger, AAAA-MM-JJ. */
export function todayLocal() {
  return toLocalInputValue().slice(0, 10)
}

/** Montant en francs CFA, sans décimales : « 1 250 000 FCFA ». */
export function formatAmount(value) {
  return `${formatNumber(Math.round(Number(value ?? 0)))} FCFA`
}

/** Nombre au format français, espaces ordinaires (compatibles PDF). */
export function formatNumber(value, maximumFractionDigits = 2) {
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits })
    .format(Number(value ?? 0))
    .replace(/[\u202f\u00a0]/g, " ")
}
