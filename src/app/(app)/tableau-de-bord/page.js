import Link from "next/link"
import {
  BellRing,
  CalendarClock,
  CircleAlert,
  ShieldAlert,
  UserX,
  Users,
} from "lucide-react"

import { TrendChart } from "@/components/charts/trend-chart"
import { PageHeader } from "@/components/shared/page-header"
import { StatusBadge } from "@/components/shared/status-badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { INCIDENT_SEVERITIES } from "@/config/labels"
import { requireModule } from "@/lib/auth"
import { getDashboard } from "@/lib/data/dashboard"
import { formatAmount, formatDate } from "@/lib/format"
import { cn } from "@/lib/utils"

export const metadata = { title: "Tableau de bord" }

function Panel({ title, description, className, children }) {
  return (
    <Card className={cn("gap-0 py-0", className)}>
      <CardHeader className="border-b py-4">
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="p-4">{children}</CardContent>
    </Card>
  )
}

function Indicator({ label, value, hint, href, warning }) {
  return (
    <Link
      href={href}
      className="flex flex-col gap-1 bg-card p-4 hover:bg-muted/50"
    >
      <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {label}
        {warning && (
          <CircleAlert
            className="size-3.5 text-warning-text"
            aria-label="À surveiller"
          />
        )}
      </dt>
      <dd
        className={cn(
          "text-2xl font-semibold tracking-tight",
          warning && "text-warning-text",
        )}
        data-numeric
      >
        {value}
      </dd>
      <dd className="truncate text-xs text-muted-foreground">{hint}</dd>
    </Link>
  )
}

function AlertGroup({ icon: Icon, title, href, linkLabel, children }) {
  return (
    <div className="py-3 first:pt-0 last:pb-0">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-medium">
          <Icon className="size-4 text-warning-text" />
          {title}
        </h3>
        {href && (
          <Link
            href={href}
            className="shrink-0 text-xs text-muted-foreground hover:underline"
          >
            {linkLabel}
          </Link>
        )}
      </div>
      <ul className="space-y-1 text-sm text-muted-foreground">{children}</ul>
    </div>
  )
}

/** Postes pourvus / postes requis, site par site. */
function CoverageBars({ sites }) {
  if (sites.length === 0)
    return <p className="text-sm text-muted-foreground">Aucun site actif.</p>
  return (
    <ul className="flex flex-col gap-3">
      {sites.map((site) => {
        const ratio = site.required
          ? Math.min(1, site.assigned / site.required)
          : 1
        const short = site.gap > 0
        return (
          <li key={site.id}>
            <Link href={`/sites/${site.id}`} className="group block">
              <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate group-hover:underline">
                  {site.name}
                  {site.client && (
                    <span className="text-muted-foreground">
                      {" "}
                      · {site.client}
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    "flex shrink-0 items-center gap-1 text-xs",
                    short ? "text-warning-text" : "text-muted-foreground",
                  )}
                  data-numeric
                >
                  {short && <CircleAlert className="size-3" aria-hidden />}
                  {site.assigned} / {site.required}
                  {short && <span className="sr-only"> (sous-effectif)</span>}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-chart-1"
                  style={{ width: `${Math.round(ratio * 100)}%` }}
                />
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** Incidents ouverts par gravité, barres horizontales étiquetées. */
function SeverityBars({ rows }) {
  const max = Math.max(1, ...rows.map((r) => r.count))
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((row) => (
        <li key={row.severity}>
          <Link
            href={`/incidents?status=ouverts&severity=${row.severity}`}
            className="grid grid-cols-[5rem_1fr_2rem] items-center gap-3 text-sm hover:underline"
          >
            <span>{INCIDENT_SEVERITIES[row.severity]}</span>
            <span className="h-2 overflow-hidden rounded-full bg-muted">
              <span
                className="block h-full rounded-full bg-chart-1"
                style={{ width: `${(row.count / max) * 100}%` }}
              />
            </span>
            <span className="text-right font-medium" data-numeric>
              {row.count}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

function percent(value) {
  return value === null ? "—" : `${value} %`
}

export default async function TableauDeBordPage() {
  const user = await requireModule("/tableau-de-bord")
  const { months, kpis, alerts, coverage, operations } = await getDashboard(
    user.role,
  )

  const indicators = [
    {
      label: "Couverture des postes",
      value: percent(kpis.coverageRate),
      hint: `${kpis.filled} / ${kpis.required} postes pourvus`,
      href: "/sites?status=actif",
      warning: kpis.coverageRate !== null && kpis.coverageRate < 100,
    },
    {
      label: "Sites en sous-effectif",
      value: kpis.understaffedSites,
      hint: `sur ${kpis.activeSites} sites actifs`,
      href: "/sites?status=actif",
      warning: kpis.understaffedSites > 0,
    },
    {
      label: "Agents disponibles",
      value: kpis.available,
      hint: `actifs sans affectation, sur ${kpis.employeesActive}`,
      href: "/affectations?vue=non_affectes",
    },
    {
      label: "Fins d'affectation",
      value: kpis.endingSoon,
      hint: "dans les 7 prochains jours",
      href: "/affectations",
      warning: kpis.endingSoon > 0,
    },
  ]
  if (operations)
    indicators.push(
      {
        label: "Incidents ouverts",
        value: kpis.openIncidents,
        hint:
          kpis.seriousOpen > 0
            ? `dont ${kpis.seriousOpen} grave${kpis.seriousOpen > 1 ? "s" : ""}`
            : "aucun grave",
        href: "/incidents?status=ouverts",
        warning: kpis.seriousOpen > 0,
      },
      {
        label: "Présence aux contrôles",
        value: percent(kpis.presenceRate),
        hint:
          kpis.presenceChecks > 0
            ? `${kpis.presenceChecks} agents contrôlés en 30 jours`
            : "aucun contrôle en 30 jours",
        href: "/rapports-controle",
        warning: kpis.presenceRate !== null && kpis.presenceRate < 90,
      },
      {
        label: "Devis en attente",
        value: kpis.pendingQuotes,
        hint: formatAmount(kpis.pendingAmount),
        href: "/devis?status=envoye",
      },
      {
        label: "Devis acceptés",
        value: percent(kpis.acceptanceRate),
        hint:
          kpis.decidedQuotes > 0
            ? `des ${kpis.decidedQuotes} devis tranchés sur 12 mois`
            : "aucun devis tranché sur 12 mois",
        href: "/devis?status=accepte",
      },
    )

  const alertCount =
    alerts.understaffed.length +
    (alerts.unassigned.length > 0 ? 1 : 0) +
    alerts.endingSoon.length +
    alerts.seriousIncidents.length

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Tableau de bord" />

      <section aria-label="Indicateurs clés">
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-4">
          {indicators.map((indicator) => (
            <Indicator key={indicator.label} {...indicator} />
          ))}
        </dl>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="À traiter">
          {alertCount === 0 ? (
            <Empty className="p-4">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <BellRing />
                </EmptyMedia>
                <EmptyTitle>Rien à signaler</EmptyTitle>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="divide-y">
              {alerts.seriousIncidents.length > 0 && (
                <AlertGroup
                  icon={ShieldAlert}
                  title={`Incidents graves non résolus (${alerts.seriousIncidents.length})`}
                  href="/incidents?status=ouverts"
                  linkLabel="Voir les incidents"
                >
                  {alerts.seriousIncidents.map((i) => (
                    <li key={i.id} className="flex justify-between gap-2">
                      <Link
                        href={`/incidents/${i.id}`}
                        className="truncate hover:underline"
                      >
                        {i.reference} · {i.title}
                      </Link>
                      <StatusBadge status={i.severity} />
                    </li>
                  ))}
                </AlertGroup>
              )}
              {alerts.understaffed.length > 0 && (
                <AlertGroup
                  icon={Users}
                  title={`Sites en sous-effectif (${alerts.understaffed.length})`}
                  href="/sites?status=actif"
                  linkLabel="Voir les sites"
                >
                  {alerts.understaffed.slice(0, 5).map((site) => (
                    <li key={site.id} className="flex justify-between gap-2">
                      <Link
                        href={`/sites/${site.id}`}
                        className="truncate hover:underline"
                      >
                        {site.name}
                      </Link>
                      <span className="shrink-0 text-warning-text" data-numeric>
                        {site.gap} poste{site.gap > 1 ? "s" : ""} à pourvoir
                      </span>
                    </li>
                  ))}
                </AlertGroup>
              )}
              {alerts.endingSoon.length > 0 && (
                <AlertGroup
                  icon={CalendarClock}
                  title={`Affectations se terminant sous 7 jours (${alerts.endingSoon.length})`}
                  href="/affectations"
                  linkLabel="Voir les affectations"
                >
                  {alerts.endingSoon.slice(0, 5).map((a) => (
                    <li key={a.id} className="flex justify-between gap-2">
                      <span className="truncate">
                        {a.first_name} {a.last_name} · {a.site_name}
                      </span>
                      <span className="shrink-0">{formatDate(a.end_date)}</span>
                    </li>
                  ))}
                </AlertGroup>
              )}
              {alerts.unassigned.length > 0 && (
                <AlertGroup
                  icon={UserX}
                  title={`Agents actifs sans affectation (${alerts.unassigned.length})`}
                  href="/affectations?vue=non_affectes"
                  linkLabel="Affecter"
                >
                  <li className="truncate">
                    {alerts.unassigned
                      .slice(0, 5)
                      .map((e) => `${e.first_name} ${e.last_name}`)
                      .join(", ")}
                    {alerts.unassigned.length > 5 && "…"}
                  </li>
                </AlertGroup>
              )}
            </div>
          )}
        </Panel>

        <Panel
          title="Couverture des sites"
          description="Agents affectés / postes requis, sites les moins couverts d'abord."
        >
          <CoverageBars sites={coverage} />
        </Panel>

        {operations && (
          <>
            <Panel
              title="Contrôles et incidents"
              description="Nombre par mois, sur 12 mois."
            >
              <TrendChart
                label="Contrôles et incidents par mois"
                categories={months}
                series={[
                  {
                    name: "Contrôles",
                    color: "var(--chart-1)",
                    values: operations.activity.reports,
                  },
                  {
                    name: "Incidents",
                    color: "var(--chart-2)",
                    values: operations.activity.incidents,
                  },
                ]}
              />
            </Panel>

            <Panel
              title="Taux de présence"
              description="Agents présents lors des contrôles, par mois."
            >
              <TrendChart
                label="Taux de présence lors des contrôles, par mois"
                unit="percent"
                categories={months}
                series={[
                  {
                    name: "Présence",
                    color: "var(--chart-1)",
                    values: operations.presenceByMonth,
                  },
                ]}
              />
            </Panel>

            <Panel
              title="Devis acceptés"
              description="Montant accepté par mois, en francs CFA."
            >
              <TrendChart
                kind="bar"
                label="Montant des devis acceptés par mois"
                unit="amount"
                categories={months}
                series={[
                  {
                    name: "Montant accepté",
                    color: "var(--chart-1)",
                    values: operations.acceptedByMonth,
                  },
                ]}
              />
            </Panel>

            <Panel
              title="Incidents ouverts par gravité"
              description="Nouveaux ou en cours."
            >
              <SeverityBars rows={operations.openBySeverity} />
            </Panel>
          </>
        )}
      </div>
    </div>
  )
}
