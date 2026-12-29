import Link from "next/link"
import { Siren } from "lucide-react"

import { DataTableShell } from "@/components/shared/data-table-shell"
import { ListToolbar } from "@/components/shared/list-toolbar"
import { PageHeader } from "@/components/shared/page-header"
import { PeriodFilter } from "@/components/shared/period-filter"
import { StatusBadge } from "@/components/shared/status-badge"
import { UrlTabs } from "@/components/shared/url-tabs"
import { TableCell, TableRow } from "@/components/ui/table"
import { ALERT_STATUSES, toOptions } from "@/config/labels"
import { canWrite } from "@/config/permissions"
import { requireModule } from "@/lib/auth"
import { listAlerts, openAlerts } from "@/lib/data/alerts"
import { clientOptions } from "@/lib/data/clients"
import { formatDateTime } from "@/lib/format"
import { PAGE_SIZE } from "@/lib/list"
import { LiveAlerts } from "./live-alerts"

export const metadata = { title: "Alertes" }

const columns = [
  { key: "reference", label: "Référence", sort: "reference" },
  { key: "client", label: "Client" },
  { key: "date", label: "Déclenchée le", sort: "triggered_at" },
  {
    key: "prise",
    label: "Prise en charge le",
    className: "hidden md:table-cell",
  },
  { key: "statut", label: "Statut", sort: "status" },
]

export default async function AlertsPage({ searchParams }) {
  const user = await requireModule("/alertes")
  const params = await searchParams
  const history = params.vue === "historique"

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Alertes"
        actions={
          <UrlTabs
            value={history ? "historique" : "direct"}
            tabs={[
              { value: "direct", label: "En direct" },
              { value: "historique", label: "Historique" },
            ]}
          />
        }
      />
      {history ? (
        <AlertHistory params={params} />
      ) : (
        <LiveAlerts
          initialAlerts={await openAlerts()}
          writable={canWrite(user.role, "/alertes")}
        />
      )}
    </div>
  )
}

async function AlertHistory({ params }) {
  const [{ rows, total, page }, clients] = await Promise.all([
    listAlerts(params),
    clientOptions({ activeOnly: false }),
  ])
  const hasFilters =
    params.q || params.status || params.client || params.du || params.au

  return (
    <DataTableShell
      columns={columns}
      rows={rows}
      total={total}
      page={page}
      pageSize={PAGE_SIZE}
      defaultSort="triggered_at"
      toolbar={
        <ListToolbar
          searchPlaceholder="Référence"
          filters={[
            {
              param: "status",
              label: "Statut",
              allLabel: "Tous les statuts",
              options: toOptions(ALERT_STATUSES),
            },
            {
              param: "client",
              label: "Client",
              allLabel: "Tous les clients",
              options: clients,
            },
          ]}
        >
          <PeriodFilter />
        </ListToolbar>
      }
      empty={{
        icon: Siren,
        title: hasFilters ? "Aucun résultat" : "Aucune alerte reçue",
        description:
          "Toutes les alertes des clients sont conservées ici, avec l'historique de leur traitement.",
      }}
      renderRow={(a) => (
        <TableRow key={a.id}>
          <TableCell data-numeric>
            <Link
              href={`/alertes/${a.id}`}
              className="font-medium hover:underline"
            >
              {a.reference}
            </Link>
          </TableCell>
          <TableCell className="max-w-64 truncate">{a.client.name}</TableCell>
          <TableCell data-numeric>{formatDateTime(a.triggered_at)}</TableCell>
          <TableCell className="hidden md:table-cell" data-numeric>
            {formatDateTime(a.acknowledged_at)}
          </TableCell>
          <TableCell>
            <StatusBadge status={a.status} />
          </TableCell>
        </TableRow>
      )}
    />
  )
}
