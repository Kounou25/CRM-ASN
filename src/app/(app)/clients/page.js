import Link from "next/link"
import { Building2, Plus } from "lucide-react"

import { DataTableShell } from "@/components/shared/data-table-shell"
import { ListToolbar } from "@/components/shared/list-toolbar"
import { PageHeader } from "@/components/shared/page-header"
import { RowActions } from "@/components/shared/row-actions"
import { StatusBadge } from "@/components/shared/status-badge"
import { statusMenuItems } from "@/components/shared/status-toggle"
import { TableCell, TableRow } from "@/components/ui/table"
import {
  CLIENT_TYPES,
  RECORD_STATUSES,
  REGIONS,
  toOptions,
} from "@/config/labels"
import { canWrite } from "@/config/permissions"
import { requireModule } from "@/lib/auth"
import { listClients } from "@/lib/data/clients"
import { PAGE_SIZE } from "@/lib/list"
import { setClientStatus } from "./actions"
import { ClientSheet } from "./client-form"

export const metadata = { title: "Clients" }

const columns = [
  { key: "client", label: "Client", sort: "name" },
  { key: "type", label: "Type", className: "hidden sm:table-cell" },
  {
    key: "contact",
    label: "Contact principal",
    className: "hidden lg:table-cell",
  },
  { key: "telephone", label: "Téléphone", className: "hidden md:table-cell" },
  {
    key: "ville",
    label: "Ville",
    className: "hidden xl:table-cell",
    sort: "city",
  },
  {
    key: "sites",
    label: "Sites",
    className: "hidden md:table-cell text-right",
  },
  { key: "statut", label: "Statut", sort: "status" },
  {
    key: "actions",
    label: <span className="sr-only">Actions</span>,
    className: "w-12",
  },
]

export default async function ClientsPage({ searchParams }) {
  const user = await requireModule("/clients")
  const params = await searchParams
  const { rows, total, page } = await listClients(params)
  const writable = canWrite(user.role, "/clients")

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Clients"
        actions={
          writable && <ClientSheet label="Nouveau client" icon={<Plus />} />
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
            searchPlaceholder="Rechercher un client ou un contact"
            filters={[
              {
                param: "type",
                label: "Type",
                allLabel: "Tous les types",
                options: toOptions(CLIENT_TYPES),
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
          icon: Building2,
          title:
            params.q || params.type || params.status || params.region
              ? "Aucun résultat"
              : "Aucun client enregistré",
          description:
            "Ajoutez un client pour pouvoir ensuite lui associer des sites de surveillance.",
        }}
        renderRow={(client) => (
          <TableRow key={client.id}>
            <TableCell>
              <Link
                href={`/clients/${client.id}`}
                className="font-medium hover:underline"
              >
                {client.name}
              </Link>
            </TableCell>
            <TableCell className="hidden sm:table-cell">
              {CLIENT_TYPES[client.client_type]}
            </TableCell>
            <TableCell className="hidden lg:table-cell">
              {client.contact_name ?? "—"}
            </TableCell>
            <TableCell className="hidden md:table-cell">
              {client.phone ?? "—"}
            </TableCell>
            <TableCell className="hidden xl:table-cell">
              {client.city ?? "—"}
            </TableCell>
            <TableCell className="hidden text-right md:table-cell" data-numeric>
              {client.site_count}
            </TableCell>
            <TableCell>
              <StatusBadge status={client.status} />
            </TableCell>
            <TableCell>
              <RowActions
                viewHref={`/clients/${client.id}`}
                items={
                  writable
                    ? statusMenuItems({
                        status: client.status,
                        noun: "ce client",
                        activate: setClientStatus.bind(
                          null,
                          client.id,
                          "actif",
                        ),
                        deactivate: setClientStatus.bind(
                          null,
                          client.id,
                          "inactif",
                        ),
                        deactivateHint:
                          "Impossible tant que le client a des sites actifs.",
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
