import Link from "next/link"
import { notFound } from "next/navigation"
import { Navigation } from "lucide-react"

import { BackLink } from "@/components/shared/back-link"
import { DetailGrid, Section } from "@/components/shared/detail-grid"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { directionsUrl } from "@/config/alerts"
import { ALERT_STATUSES } from "@/config/labels"
import { canWrite } from "@/config/permissions"
import { requireModule } from "@/lib/auth"
import { getAlert } from "@/lib/data/alerts"
import { formatDateTime } from "@/lib/format"
import { AcknowledgeButton } from "../acknowledge-button"
import { AlertsMap } from "../alerts-map"
import { AlertStatusDialog } from "../status-dialog"

export const metadata = { title: "Alerte" }

export default async function AlertPage({ params }) {
  const user = await requireModule("/alertes")
  const { id } = await params
  const alert = await getAlert(id)
  if (!alert) notFound()
  const { client } = alert

  return (
    <div className="flex flex-col gap-4">
      <BackLink href="/alertes">Alertes</BackLink>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground" data-numeric>
            {alert.reference}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight">
              {client.name}
            </h1>
            <StatusBadge status={alert.status} />
          </div>
        </div>
        {canWrite(user.role, "/alertes") && (
          <div className="flex flex-wrap gap-2">
            {alert.status === "nouvelle" && <AcknowledgeButton alert={alert} />}
            <AlertStatusDialog alert={alert} />
          </div>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="flex flex-col gap-4">
          <Section
            title="Position au déclenchement"
            actions={
              <Button asChild variant="outline" size="sm">
                <a href={directionsUrl(alert)} target="_blank" rel="noreferrer">
                  <Navigation />
                  Itinéraire
                </a>
              </Button>
            }
            className="overflow-hidden"
            flush
          >
            <AlertsMap alerts={[alert]} className="h-80" />
          </Section>
          <Section title="Détails">
            <DetailGrid
              items={[
                {
                  label: "Client",
                  value: (
                    <Link
                      href={`/clients/${client.id}`}
                      className="text-primary hover:underline"
                    >
                      {client.name}
                    </Link>
                  ),
                },
                { label: "Contact", value: client.contact_name },
                { label: "Téléphone", value: client.phone },
                {
                  label: "Adresse",
                  value: [client.address, client.city]
                    .filter(Boolean)
                    .join(", "),
                },
                {
                  label: "Déclenchée le",
                  value: formatDateTime(alert.triggered_at),
                },
                {
                  label: "Prise en charge le",
                  value: formatDateTime(alert.acknowledged_at),
                },
                {
                  label: "Coordonnées",
                  value: `${alert.latitude}, ${alert.longitude}`,
                },
                {
                  label: "Précision du GPS",
                  value:
                    alert.accuracy === null
                      ? null
                      : `${Math.round(alert.accuracy)} m`,
                },
                { label: "Message", value: alert.message, wide: true },
              ]}
            />
          </Section>
        </div>

        <Section
          title="Évolution"
          description="Historique des changements de statut."
        >
          <ol className="relative grid gap-4 border-l pl-4">
            {alert.history.map((h) => (
              <li key={h.id} className="relative">
                <span className="absolute top-1.5 -left-[21px] size-2.5 rounded-full border-2 border-card bg-primary" />
                <p className="text-sm font-medium">
                  {h.from_status
                    ? `${ALERT_STATUSES[h.from_status]} vers ${ALERT_STATUSES[h.to_status]}`
                    : "Déclenchée par le client"}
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
