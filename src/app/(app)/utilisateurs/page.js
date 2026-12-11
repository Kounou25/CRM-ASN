import Link from "next/link"
import { Plus, UserCog } from "lucide-react"

import { DataTableShell } from "@/components/shared/data-table-shell"
import { ListToolbar } from "@/components/shared/list-toolbar"
import { PageHeader } from "@/components/shared/page-header"
import { RowActions } from "@/components/shared/row-actions"
import { StatusBadge } from "@/components/shared/status-badge"
import { statusMenuItems } from "@/components/shared/status-toggle"
import { Badge } from "@/components/ui/badge"
import { TableCell, TableRow } from "@/components/ui/table"
import { toOptions } from "@/config/labels"
import { ROLES } from "@/config/permissions"
import { requireModule } from "@/lib/auth"
import { linkableEmployees, listUsers } from "@/lib/data/users"
import { PAGE_SIZE } from "@/lib/list"
import { setUserActive } from "./actions"
import { UserSheet } from "./user-form"

export const metadata = { title: "Utilisateurs et accès" }

const columns = [
  { key: "utilisateur", label: "Utilisateur", sort: "full_name" },
  {
    key: "email",
    label: "Email",
    className: "hidden md:table-cell",
    sort: "email",
  },
  {
    key: "role",
    label: "Rôle",
    className: "hidden sm:table-cell",
    sort: "role",
  },
  {
    key: "employe",
    label: "Fiche employé associée",
    className: "hidden lg:table-cell",
  },
  { key: "statut", label: "Statut" },
  {
    key: "actions",
    label: <span className="sr-only">Actions</span>,
    className: "w-24",
  },
]

export default async function UtilisateursPage({ searchParams }) {
  const me = await requireModule("/utilisateurs")
  const params = await searchParams
  const [{ rows, total, page }, employees] = await Promise.all([
    listUsers(params),
    linkableEmployees(),
  ])

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Utilisateurs et accès"
        actions={
          <UserSheet
            employees={employees}
            label="Nouvel utilisateur"
            icon={<Plus />}
          />
        }
      />
      <DataTableShell
        columns={columns}
        rows={rows}
        total={total}
        page={page}
        pageSize={PAGE_SIZE}
        defaultSort="full_name"
        toolbar={
          <ListToolbar
            searchPlaceholder="Rechercher par nom ou email"
            filters={[
              {
                param: "role",
                label: "Rôle",
                allLabel: "Tous les rôles",
                options: toOptions(ROLES),
              },
              {
                param: "status",
                label: "Statut",
                allLabel: "Tous les statuts",
                options: [
                  { value: "actif", label: "Actif" },
                  { value: "desactive", label: "Désactivé" },
                ],
              },
            ]}
          />
        }
        empty={{
          icon: UserCog,
          title:
            params.q || params.role || params.status
              ? "Aucun résultat"
              : "Aucun compte utilisateur",
        }}
        renderRow={(user) => {
          const isSelf = user.id === me.id
          return (
            <TableRow key={user.id}>
              <TableCell>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{user.full_name}</span>
                  {isSelf && <Badge variant="outline">Vous</Badge>}
                </div>
                <div className="text-xs text-muted-foreground md:hidden">
                  {user.email}
                </div>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                {user.email}
              </TableCell>
              <TableCell className="hidden sm:table-cell">
                {ROLES[user.role]}
              </TableCell>
              <TableCell className="hidden lg:table-cell">
                {user.employees ? (
                  <Link
                    href={`/personnel/${user.employees.id}`}
                    className="hover:underline"
                  >
                    {user.employees.last_name} {user.employees.first_name}
                  </Link>
                ) : (
                  "—"
                )}
              </TableCell>
              <TableCell>
                <StatusBadge status={user.is_active ? "actif" : "desactive"} />
              </TableCell>
              <TableCell>
                <div className="flex justify-end gap-1">
                  <UserSheet
                    user={user}
                    employees={employees}
                    isSelf={isSelf}
                  />
                  {!isSelf && (
                    <RowActions
                      items={statusMenuItems({
                        status: user.is_active ? "actif" : "inactif",
                        noun: "ce compte",
                        activate: setUserActive.bind(null, user.id, true),
                        deactivate: setUserActive.bind(null, user.id, false),
                        deactivateHint:
                          "L'utilisateur ne pourra plus se connecter. Ses données et son historique sont conservés.",
                      })}
                    />
                  )}
                </div>
              </TableCell>
            </TableRow>
          )
        }}
      />
    </div>
  )
}
