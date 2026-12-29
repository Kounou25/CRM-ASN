import Link from "next/link"
import {
  CalendarClock,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  ShieldAlert,
  Users,
} from "lucide-react"

import { TrendChart } from "@/components/charts/trend-chart"
import { PageHeader } from "@/components/shared/page-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { requireModule } from "@/lib/auth"
import { getDashboard } from "@/lib/data/dashboard"
import { formatAmount, formatDate, fullName } from "@/lib/format"
import { cn } from "@/lib/utils"

export const metadata = { title: "Tableau de bord" }

function Panel({ title, children }) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">{children}</CardContent>
    </Card>
  )
}

function Indicator({ label, value, hint, href, warning }) {
  return (
    <Link
      href={href}
      className="flex flex-col gap-1 bg-card p-4 hover:bg-muted/50"
    >
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-semibold tracking-tight" data-numeric>
        {value}
      </dd>
      <dd
        className={cn(
          "flex items-center gap-1 text-xs",
          warning ? "text-warning-text" : "text-muted-foreground",
        )}
      >
        {warning && <CircleAlert className="size-3 shrink-0" aria-hidden />}
        {hint}
      </dd>
    </Link>
  )
}

/** Un sujet à traiter par ligne : le total, puis quelques exemples. */
function TodoItem({ icon: Icon, title, detail, href }) {
  return (
    <li>
      <Link
        href={href}
        className="-mx-2 flex items-center gap-3 rounded-md px-2 py-3 hover:bg-muted/50"
      >
        <Icon className="size-4 shrink-0 text-warning-text" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">{title}</span>
          <span className="block truncate text-xs text-muted-foreground">
            {detail}
          </span>
        </span>
        <ChevronRight
          className="size-4 shrink-0 text-muted-foreground"
          aria-hidden
        />
      </Link>
    </li>
  )
}

function plural(count, one, many) {
  return `${count} ${count > 1 ? many : one}`
}

function summary(items, total, format) {
  return items.map(format).join(", ") + (total > items.length ? "…" : "")
}

function todoItems({ kpis, todo }) {
  const items = []
  if (kpis.seriousOpen > 0)
    items.push({
      icon: ShieldAlert,
      title: plural(
        kpis.seriousOpen,
        "incident grave non résolu",
        "incidents graves non résolus",
      ),
      detail: summary(todo.seriousIncidents, kpis.seriousOpen, (i) => i.title),
      href:
        kpis.seriousOpen === 1
          ? `/incidents/${todo.seriousIncidents[0].id}`
          : "/incidents?status=ouverts",
    })
  if (kpis.understaffedSites > 0)
    items.push({
      icon: Users,
      title: plural(
        kpis.understaffedSites,
        "site en sous-effectif",
        "sites en sous-effectif",
      ),
      detail: summary(
        todo.understaffed,
        kpis.understaffedSites,
        (s) => `${s.name} (${s.gap} à pourvoir)`,
      ),
      href:
        kpis.understaffedSites === 1
          ? `/sites/${todo.understaffed[0].id}`
          : "/sites?status=actif",
    })
  if (kpis.endingSoon > 0)
    items.push({
      icon: CalendarClock,
      title: plural(
        kpis.endingSoon,
        "affectation se termine sous 7 jours",
        "affectations se terminent sous 7 jours",
      ),
      detail: summary(
        todo.endingSoon,
        kpis.endingSoon,
        (a) => `${fullName(a)} (${formatDate(a.end_date)})`,
      ),
      href: "/affectations",
    })
  return items
}

export default async function TableauDeBordPage() {
  const user = await requireModule("/tableau-de-bord")
  const dashboard = await getDashboard(user.role)
  const { kpis, activity } = dashboard
  const todo = todoItems(dashboard)

  const indicators = [
    {
      label: "Postes pourvus",
      value: kpis.coverageRate === null ? "—" : `${kpis.coverageRate} %`,
      hint: `${kpis.filled} sur ${kpis.required}`,
      href: "/sites?status=actif",
      warning: kpis.coverageRate !== null && kpis.coverageRate < 100,
    },
    {
      label: "Agents disponibles",
      value: kpis.available,
      hint: `sur ${plural(kpis.employeesActive, "actif", "actifs")}`,
      href: "/affectations?vue=non_affectes",
    },
  ]
  if (activity)
    indicators.push(
      {
        label: "Incidents ouverts",
        value: kpis.openIncidents,
        hint:
          kpis.seriousOpen > 0
            ? `dont ${plural(kpis.seriousOpen, "grave", "graves")}`
            : "aucun grave",
        href: "/incidents?status=ouverts",
        warning: kpis.seriousOpen > 0,
      },
      {
        label: "Devis en attente",
        value: kpis.pendingQuotes,
        hint: formatAmount(kpis.pendingAmount),
        href: "/devis?status=envoye",
      },
    )

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Tableau de bord" />

      <section aria-label="Indicateurs clés">
        <dl
          className={cn(
            "grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border",
            activity && "lg:grid-cols-4",
          )}
        >
          {indicators.map((indicator) => (
            <Indicator key={indicator.label} {...indicator} />
          ))}
        </dl>
      </section>

      <div className={cn("grid gap-6", activity && "lg:grid-cols-2")}>
        <Panel title="À traiter">
          {todo.length === 0 ? (
            <Empty className="p-4">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <CircleCheck />
                </EmptyMedia>
                <EmptyTitle>Rien à signaler</EmptyTitle>
              </EmptyHeader>
            </Empty>
          ) : (
            <ul className="-my-1 divide-y">
              {todo.map((item) => (
                <TodoItem key={item.title} {...item} />
              ))}
            </ul>
          )}
        </Panel>

        {activity && (
          <Panel title="Contrôles et incidents sur 12 mois">
            <TrendChart
              label="Contrôles et incidents par mois"
              categories={activity.months}
              series={[
                {
                  name: "Contrôles",
                  color: "var(--chart-1)",
                  values: activity.reports,
                },
                {
                  name: "Incidents",
                  color: "var(--chart-2)",
                  values: activity.incidents,
                },
              ]}
            />
          </Panel>
        )}
      </div>
    </div>
  )
}
