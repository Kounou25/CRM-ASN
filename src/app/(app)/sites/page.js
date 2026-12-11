import Link from "next/link"
import { MapPin, Plus } from "lucide-react"

import { DataTableShell } from "@/components/shared/data-table-shell"
import { ListToolbar } from "@/components/shared/list-toolbar"
import { PageHeader } from "@/components/shared/page-header"
import { RowActions } from "@/components/shared/row-actions"
import { StatusBadge } from "@/components/shared/status-badge"
import { statusMenuItems } from "@/components/shared/status-toggle"
import { TableCell, TableRow } from "@/components/ui/table"
import { RECORD_STATUSES, REGIONS, toOptions } from "@/config/labels"
import { canWrite } from "@/config/permissions"
import { requireModule } from "@/lib/auth"
import { clientOptions } from "@/lib/data/clients"
import { listSites } from "@/lib/data/sites"
import { formatTimeRange } from "@/lib/format"
import { PAGE_SIZE } from "@/lib/list"
import { cn } from "@/lib/utils"
import { setSiteStatus } from "./actions"
import { SiteSheet } from "./site-form"

export const metadata = { title: "Sites" }

const columns = [
  { key: "site", label: "Site", sort: "name" },
  { key: "client", label: "Client", className: "hidden sm:table-cell" },
  {
    key: "ville",
    label: "Ville",
    className: "hidden lg:table-cell",
    sort: "city",
  },
  {
    key: "effectif",
    label: "Affecté / requis",
    className: "hidden md:table-cell text-right",
  },
  { key: "horaires", label: "Horaires", className: "hidden xl:table-cell" },
  { key: "statut", label: "Statut", sort: "status" },
  {
    key: "actions",
    label: <span className="sr-only">Actions</span>,
    className: "w-12",
  },
]

export default async function SitesPage({ searchParams }) {
  const user = await requireModule("/sites")
  const params = await searchParams
  const [{ rows, total, page }, allClients, activeClients] = await Promise.all([
    listSites(params),
    clientOptions({ activeOnly: false }),
    clientOptions(),
  ])
  const writable = canWrite(user.role, "/sites")

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Sites"
        actions={
          writable && (
            <SiteSheet
              clients={activeClients}
              label="Nouveau site"
              icon={<Plus />}
              defaultOpen={params.nouveau === "1"}
              defaultClientId={params.client}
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
        defaultSort="name"
        toolbar={
          <ListToolbar
            searchPlaceholder="Rechercher un site ou une ville"
            filters={[
              {
                param: "client",
                label: "Client",
                allLabel: "Tous les clients",
                options: allClients,
              },
              {
                param: "status",
                label: "Statut",
                allLabel: "Tous les statuts",
                options: toOptions(RECORD_STATUSES),
              },
              {
                param: "region",
                label: "Région",
                allLabel: "Toutes les régions",
                options: toOptions(REGIONS),
              },
            ]}
          />
        }
        empty={{
          icon: MapPin,
          title:
            params.q || params.client || params.status || params.region
              ? "Aucun résultat"
              : "Aucun site enregistré",
          description:
            "Chaque site doit être associé à un client. Créez d'abord un client, puis ses sites.",
        }}
        renderRow={(site) => (
          <TableRow key={site.id}>
            <TableCell>
              <Link
                href={`/sites/${site.id}`}
                className="font-medium hover:underline"
              >
                {site.name}
              </Link>
            </TableCell>
            <TableCell className="hidden sm:table-cell">
              {site.client?.name}
            </TableCell>
            <TableCell className="hidden lg:table-cell">
              {site.city ?? "—"}
            </TableCell>
            <TableCell
              className={cn(
                "hidden text-right md:table-cell",
                site.status === "actif" &&
                  site.assigned < site.required_headcount &&
                  "text-warning-text",
              )}
              data-numeric
            >
              {site.assigned} / {site.required_headcount}
            </TableCell>
            <TableCell className="hidden xl:table-cell" data-numeric>
              {formatTimeRange(site.service_start_time, site.service_end_time)}
            </TableCell>
            <TableCell>
              <StatusBadge status={site.status} />
            </TableCell>
            <TableCell>
              <RowActions
                viewHref={`/sites/${site.id}`}
                items={
                  writable
                    ? statusMenuItems({
                        status: site.status,
                        noun: "ce site",
                        activate: setSiteStatus.bind(null, site.id, "actif"),
                        deactivate: setSiteStatus.bind(
                          null,
                          site.id,
                          "inactif",
                        ),
                        deactivateHint:
                          "Impossible tant que des affectations sont en cours ou programmées.",
                      })
                    : []
                }
              />
            </TableCell>
          </TableRow>
        )}
      />
    </div>
  )
}
