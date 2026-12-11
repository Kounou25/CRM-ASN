import Link from "next/link"
import { Plus, TriangleAlert } from "lucide-react"

import { DataTableShell } from "@/components/shared/data-table-shell"
import { ListToolbar } from "@/components/shared/list-toolbar"
import { PageHeader } from "@/components/shared/page-header"
import { PeriodFilter } from "@/components/shared/period-filter"
import { StatusBadge } from "@/components/shared/status-badge"
import { TableCell, TableRow } from "@/components/ui/table"
import {
  INCIDENT_CATEGORIES,
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
  toOptions,
} from "@/config/labels"
import { canWrite } from "@/config/permissions"
import { requireModule } from "@/lib/auth"
import { employeeOptions } from "@/lib/data/employees"
import { listIncidents } from "@/lib/data/incidents"
import { siteOptions } from "@/lib/data/sites"
import { formatDateTime } from "@/lib/format"
import { PAGE_SIZE } from "@/lib/list"
import { IncidentSheet } from "./incident-form"

export const metadata = { title: "Incidents" }

const columns = [
  { key: "reference", label: "Référence", sort: "reference" },
  { key: "titre", label: "Titre" },
  { key: "site", label: "Site", className: "hidden md:table-cell" },
  { key: "categorie", label: "Catégorie", className: "hidden lg:table-cell" },
  { key: "gravite", label: "Gravité", sort: "severity" },
  {
    key: "date",
    label: "Date",
    className: "hidden sm:table-cell",
    sort: "occurred_at",
  },
  { key: "statut", label: "Statut", sort: "status" },
]

function incidentStatusKey(status) {
  return status === "en_cours" ? "incident_en_cours" : status
}

export default async function IncidentsPage({ searchParams }) {
  const user = await requireModule("/incidents")
  const params = await searchParams
  const writable = canWrite(user.role, "/incidents")
  const [{ rows, total, page }, allSites, activeSites, employees] =
    await Promise.all([
      listIncidents(params),
      siteOptions({ activeOnly: false }),
      writable ? siteOptions() : [],
      writable ? employeeOptions({ activeOnly: false }) : [],
    ])
  const hasFilters =
    params.q ||
    params.status ||
    params.severity ||
    params.category ||
    params.site ||
    params.du ||
    params.au

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Incidents"
        actions={
          writable && (
            <IncidentSheet
              sites={activeSites}
              employees={employees}
              label="Déclarer un incident"
              icon={<Plus />}
            />
          )
        }
      />
      <DataTableShell
        columns={columns}
        rows={rows}
        total={total}
        page={page}
        pageSize={PAGE_SIZE}
        defaultSort="occurred_at"
        toolbar={
          <ListToolbar
            searchPlaceholder="Référence ou titre"
            filters={[
              {
                param: "status",
                label: "Statut",
                allLabel: "Tous les statuts",
                options: [
                  { value: "ouverts", label: "Ouverts (nouveaux et en cours)" },
                  ...toOptions(INCIDENT_STATUSES),
                ],
              },
              {
                param: "severity",
                label: "Gravité",
                allLabel: "Toutes les gravités",
                options: toOptions(INCIDENT_SEVERITIES),
              },
              {
                param: "category",
                label: "Catégorie",
                allLabel: "Toutes les catégories",
                options: toOptions(INCIDENT_CATEGORIES),
              },
              {
                param: "site",
                label: "Site",
                allLabel: "Tous les sites",
                options: allSites,
              },
            ]}
          >
            <PeriodFilter />
          </ListToolbar>
        }
        empty={{
          icon: TriangleAlert,
          title: hasFilters ? "Aucun résultat" : "Aucun incident déclaré",
          description:
            "Chaque incident reçoit une référence unique et conserve l'historique de ses changements de statut.",
        }}
        renderRow={(i) => (
          <TableRow key={i.id}>
            <TableCell data-numeric>
              <Link
                href={`/incidents/${i.id}`}
                className="font-medium hover:underline"
              >
                {i.reference}
              </Link>
            </TableCell>
            <TableCell className="max-w-64 truncate">{i.title}</TableCell>
            <TableCell className="hidden md:table-cell">
              {i.site?.name}
            </TableCell>
            <TableCell className="hidden lg:table-cell">
              {INCIDENT_CATEGORIES[i.category]}
            </TableCell>
            <TableCell>
              <StatusBadge status={i.severity} />
            </TableCell>
            <TableCell className="hidden sm:table-cell" data-numeric>
              {formatDateTime(i.occurred_at)}
            </TableCell>
            <TableCell>
              <StatusBadge status={incidentStatusKey(i.status)} />
            </TableCell>
          </TableRow>
        )}
      />
    </div>
  )
}
