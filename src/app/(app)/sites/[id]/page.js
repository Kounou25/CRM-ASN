import Link from "next/link"
import { notFound } from "next/navigation"
import { Pencil } from "lucide-react"

import { BackLink } from "@/components/shared/back-link"
import { DateParam } from "@/components/shared/date-param"
import {
  DetailGrid,
  Section,
  SectionEmpty,
} from "@/components/shared/detail-grid"
import { StatusBadge } from "@/components/shared/status-badge"
import { StatusToggle } from "@/components/shared/status-toggle"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { WEEK_DAYS } from "@/config/labels"
import { canWrite } from "@/config/permissions"
import { requireModule } from "@/lib/auth"
import { clientOptions } from "@/lib/data/clients"
import { getSiteDetail } from "@/lib/data/sites"
import {
  formatDate,
  formatDateTime,
  formatTimeRange,
  todayLocal,
} from "@/lib/format"
import { cn } from "@/lib/utils"
import { setSiteStatus } from "../actions"
import { SiteSheet } from "../site-form"

export const metadata = { title: "Fiche site" }

const DATE = /^\d{4}-\d{2}-\d{2}$/

function AssignmentRows({ rows }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Agent</TableHead>
          <TableHead className="hidden md:table-cell">Équipe</TableHead>
          <TableHead className="hidden sm:table-cell">Période</TableHead>
          <TableHead className="hidden lg:table-cell">Horaires</TableHead>
          <TableHead>Statut</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((a) => (
          <TableRow key={a.id}>
            <TableCell>
              <Link
                href={`/personnel/${a.employee_id}`}
                className="font-medium hover:underline"
              >
                {a.last_name} {a.first_name}
              </Link>
              <span
                className="ml-1.5 text-xs text-muted-foreground"
                data-numeric
              >
                {a.matricule}
              </span>
            </TableCell>
            <TableCell className="hidden md:table-cell">
              {a.team_name ?? "—"}
            </TableCell>
            <TableCell className="hidden sm:table-cell" data-numeric>
              {formatDate(a.start_date)} au{" "}
              {a.end_date ? formatDate(a.end_date) : "…"}
            </TableCell>
            <TableCell className="hidden lg:table-cell" data-numeric>
              {formatTimeRange(a.start_time, a.end_time)}
            </TableCell>
            <TableCell>
              <StatusBadge status={a.status} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export default async function SitePage({ params, searchParams }) {
  const user = await requireModule("/sites")
  const { id } = await params
  const query = await searchParams
  const date = DATE.test(query.date ?? "") ? query.date : todayLocal()
  const withOperations = ["admin", "operations"].includes(user.role)
  const [site, clients] = await Promise.all([
    getSiteDetail(id, { date, withOperations }),
    clientOptions(),
  ])
  if (!site) notFound()
  const writable = canWrite(user.role, "/sites")
  const understaffed =
    site.status === "actif" && site.assigned < site.required_headcount

  return (
    <div className="flex flex-col gap-4">
      <BackLink href="/sites">Sites</BackLink>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-lg font-semibold tracking-tight">
              {site.name}
            </h1>
            <StatusBadge status={site.status} />
          </div>
          <p className="text-sm text-muted-foreground">
            Client :{" "}
            <Link
              href={`/clients/${site.client.id}`}
              className="text-primary hover:underline"
            >
              {site.client.name}
            </Link>
          </p>
        </div>
        {writable && (
          <div className="flex flex-wrap gap-2">
            <StatusToggle
              status={site.status}
              noun="ce site"
              activate={setSiteStatus.bind(null, site.id, "actif")}
              deactivate={setSiteStatus.bind(null, site.id, "inactif")}
              deactivateHint="Impossible tant que des affectations sont en cours ou programmées. Clôturez-les d'abord."
            />
            <SiteSheet
              site={site}
              clients={clients}
              label="Modifier"
              icon={<Pencil />}
            />
          </div>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-4">
        <div className="bg-card p-4">
          <dt className="text-xs text-muted-foreground">Effectif requis</dt>
          <dd className="text-xl font-semibold" data-numeric>
            {site.required_headcount}
          </dd>
        </div>
        <div className="bg-card p-4">
          <dt className="text-xs text-muted-foreground">
            Effectif affecté le {formatDate(date)}
          </dt>
          <dd
            className={cn(
              "text-xl font-semibold",
              understaffed && "text-warning-text",
            )}
            data-numeric
          >
            {site.assigned}
          </dd>
        </div>
        <div className="bg-card p-4">
          <dt className="text-xs text-muted-foreground">Horaires</dt>
          <dd className="text-sm font-medium" data-numeric>
            {formatTimeRange(site.service_start_time, site.service_end_time)}
          </dd>
        </div>
        <div className="bg-card p-4">
          <dt className="text-xs text-muted-foreground">Jours de service</dt>
          <dd className="text-sm font-medium">
            {site.service_days.length === 7
              ? "Tous les jours"
              : site.service_days.map((d) => WEEK_DAYS[d]).join(", ")}
          </dd>
        </div>
      </dl>

      <Section title="Informations générales">
        <DetailGrid
          items={[
            { label: "Type de surveillance", value: site.surveillance_type },
            { label: "Ville", value: site.city },
            { label: "Région", value: site.region },
            { label: "Adresse", value: site.address },
            { label: "Contact sur place", value: site.contact_name },
            { label: "Téléphone du contact", value: site.contact_phone },
            { label: "Description", value: site.description, wide: true },
          ]}
        />
      </Section>

      <Section
        title="Agents affectés"
        actions={<DateParam value={date} label="Date de l'effectif" />}
        flush
      >
        {site.current.length === 0 ? (
          <SectionEmpty>Aucun agent affecté à cette date.</SectionEmpty>
        ) : (
          <AssignmentRows rows={site.current} />
        )}
      </Section>

      <Section title="Historique des affectations" flush>
        {site.assignments.length === 0 ? (
          <SectionEmpty>Aucune affectation sur ce site.</SectionEmpty>
        ) : (
          <AssignmentRows rows={site.assignments} />
        )}
      </Section>

      {withOperations && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Section
            title="Rapports de contrôle"
            description="10 derniers."
            flush
          >
            {site.reports.length === 0 ? (
              <SectionEmpty>Aucun contrôle enregistré.</SectionEmpty>
            ) : (
              <ul className="divide-y">
                {site.reports.map((r) => {
                  const counts = { present: 0, absent: 0, en_retard: 0 }
                  r.control_report_agents.forEach(
                    (a) => (counts[a.presence] += 1),
                  )
                  return (
                    <li key={r.id}>
                      <Link
                        href={`/rapports-controle/${r.id}`}
                        className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm hover:bg-muted/50"
                      >
                        <span>
                          <span data-numeric>
                            {formatDateTime(r.controlled_at)}
                          </span>
                          <span className="text-muted-foreground">
                            {" "}
                            · {r.controller?.first_name}{" "}
                            {r.controller?.last_name}
                          </span>
                        </span>
                        <span
                          className="text-xs text-muted-foreground"
                          data-numeric
                        >
                          {counts.present} présents, {counts.absent} absents,{" "}
                          {counts.en_retard} en retard
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </Section>
          <Section title="Incidents" description="10 derniers." flush>
            {site.incidents.length === 0 ? (
              <SectionEmpty>Aucun incident sur ce site.</SectionEmpty>
            ) : (
              <ul className="divide-y">
                {site.incidents.map((i) => (
                  <li key={i.id}>
                    <Link
                      href={`/incidents/${i.id}`}
                      className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm hover:bg-muted/50"
                    >
                      <span className="min-w-0 truncate">
                        <span className="text-muted-foreground" data-numeric>
                          {i.reference}
                        </span>{" "}
                        {i.title}
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <StatusBadge
                          status={i.severity}
                          className="hidden sm:inline-flex"
                        />
                        <StatusBadge
                          status={
                            i.status === "en_cours"
                              ? "incident_en_cours"
                              : i.status
                          }
                        />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      )}
    </div>
  )
}
