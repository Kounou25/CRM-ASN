import Link from "next/link"
import { notFound } from "next/navigation"
import { Pencil } from "lucide-react"

import { BackLink } from "@/components/shared/back-link"
import { DetailGrid, Section } from "@/components/shared/detail-grid"
import { PhotoGallery } from "@/components/shared/photo-gallery"
import { StatusBadge } from "@/components/shared/status-badge"
import { INCIDENT_CATEGORIES, INCIDENT_STATUSES } from "@/config/labels"
import { canWrite } from "@/config/permissions"
import { requireModule } from "@/lib/auth"
import { employeeOptions } from "@/lib/data/employees"
import { getIncident } from "@/lib/data/incidents"
import { siteOptions } from "@/lib/data/sites"
import { formatDateTime } from "@/lib/format"
import { deleteIncidentPhoto } from "../actions"
import { IncidentSheet } from "../incident-form"
import { StatusDialog } from "./status-dialog"

export const metadata = { title: "Incident" }

const statusKey = (status) =>
  status === "en_cours" ? "incident_en_cours" : status

export default async function IncidentPage({ params }) {
  const user = await requireModule("/incidents")
  const { id } = await params
  const incident = await getIncident(id)
  if (!incident) notFound()
  const writable =
    canWrite(user.role, "/incidents") && incident.status !== "cloture"
  const [sites, employees] = writable
    ? await Promise.all([
        siteOptions({ activeOnly: false }),
        employeeOptions({ activeOnly: false }),
      ])
    : [[], []]

  const reporter = incident.reporter
    ? `${incident.reporter.first_name} ${incident.reporter.last_name} (${incident.reporter.matricule})`
    : incident.reporter_name

  return (
    <div className="flex flex-col gap-4">
      <BackLink href="/incidents">Incidents</BackLink>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground" data-numeric>
            {incident.reference}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight">
              {incident.title}
            </h1>
            <StatusBadge status={incident.severity} />
            <StatusBadge status={statusKey(incident.status)} />
          </div>
        </div>
        {writable && (
          <div className="flex flex-wrap gap-2">
            <IncidentSheet
              incident={incident}
              sites={sites}
              employees={employees}
              label="Modifier"
              icon={<Pencil />}
              variant="outline"
            />
            <StatusDialog incident={incident} />
          </div>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="flex flex-col gap-4">
          <Section title="Détails">
            <DetailGrid
              items={[
                {
                  label: "Site",
                  value: (
                    <Link
                      href={`/sites/${incident.site.id}`}
                      className="text-primary hover:underline"
                    >
                      {incident.site.name}
                    </Link>
                  ),
                },
                { label: "Client", value: incident.site.client?.name },
                {
                  label: "Catégorie",
                  value: INCIDENT_CATEGORIES[incident.category],
                },
                {
                  label: "Date et heure",
                  value: formatDateTime(incident.occurred_at),
                },
                { label: "Signalé par", value: reporter },
                { label: "Enregistré par", value: incident.created_by_name },
                {
                  label: "Description",
                  value: incident.description,
                  wide: true,
                },
                { label: "Observations", value: incident.notes, wide: true },
              ]}
            />
          </Section>
          <Section title="Photos" flush>
            <PhotoGallery
              photos={incident.photos}
              onDelete={
                writable
                  ? deleteIncidentPhoto.bind(null, incident.id)
                  : undefined
              }
            />
          </Section>
        </div>

        <Section
          title="Évolution"
          description="Historique des changements de statut."
        >
          <ol className="relative grid gap-4 border-l pl-4">
            {incident.history.map((h) => (
              <li key={h.id} className="relative">
                <span className="absolute top-1.5 -left-[21px] size-2.5 rounded-full border-2 border-card bg-primary" />
                <p className="text-sm font-medium">
                  {h.from_status
                    ? `${INCIDENT_STATUSES[h.from_status]} vers ${INCIDENT_STATUSES[h.to_status]}`
                    : `Déclaré (${INCIDENT_STATUSES[h.to_status]})`}
                </p>
                <p className="text-xs text-muted-foreground" data-numeric>
                  {formatDateTime(h.changed_at)}
                  {h.author ? ` · ${h.author}` : ""}
                </p>
                {h.comment && (
                  <p className="mt-1 text-sm whitespace-pre-line">
                    {h.comment}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </Section>
      </div>
    </div>
  )
}
