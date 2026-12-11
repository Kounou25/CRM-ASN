import Link from "next/link"
import { Plus, UsersRound } from "lucide-react"

import { DataTableShell } from "@/components/shared/data-table-shell"
import { ListToolbar } from "@/components/shared/list-toolbar"
import { PageHeader } from "@/components/shared/page-header"
import { RowActions } from "@/components/shared/row-actions"
import { StatusBadge } from "@/components/shared/status-badge"
import { statusMenuItems } from "@/components/shared/status-toggle"
import { TableCell, TableRow } from "@/components/ui/table"
import { RECORD_STATUSES, toOptions } from "@/config/labels"
import { canWrite } from "@/config/permissions"
import { requireModule } from "@/lib/auth"
import { employeeOptions } from "@/lib/data/employees"
import { listTeams } from "@/lib/data/teams"
import { PAGE_SIZE } from "@/lib/list"
import { setTeamStatus } from "./actions"
import { TeamSheet } from "./team-form"

export const metadata = { title: "Équipes" }

const columns = [
  { key: "equipe", label: "Équipe", sort: "name" },
  {
    key: "responsable",
    label: "Responsable",
    className: "hidden sm:table-cell",
  },
  { key: "membres", label: "Membres", className: "text-right" },
  {
    key: "description",
    label: "Description",
    className: "hidden lg:table-cell",
  },
  { key: "statut", label: "Statut", sort: "status" },
  {
    key: "actions",
    label: <span className="sr-only">Actions</span>,
    className: "w-12",
  },
]

export default async function EquipesPage({ searchParams }) {
  const user = await requireModule("/equipes")
  const params = await searchParams
  const writable = canWrite(user.role, "/equipes")
  const [{ rows, total, page }, leaders] = await Promise.all([
    listTeams(params),
    writable ? employeeOptions() : [],
  ])

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Équipes"
        actions={
          writable && (
            <TeamSheet
              leaders={leaders}
              label="Nouvelle équipe"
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
        defaultSort="name"
        toolbar={
          <ListToolbar
            searchPlaceholder="Rechercher une équipe"
            filters={[
              {
                param: "status",
                label: "Statut",
                allLabel: "Tous les statuts",
                options: toOptions(RECORD_STATUSES),
              },
            ]}
          />
        }
        empty={{
          icon: UsersRound,
          title: params.q || params.status ? "Aucun résultat" : "Aucune équipe",
          description: "Créez une équipe, puis ajoutez-y des employés actifs.",
        }}
        renderRow={(team) => (
          <TableRow key={team.id}>
            <TableCell>
              <Link
                href={`/equipes/${team.id}`}
                className="font-medium hover:underline"
              >
                {team.name}
              </Link>
            </TableCell>
            <TableCell className="hidden sm:table-cell">
              {team.leader
                ? `${team.leader.first_name} ${team.leader.last_name}`
                : "—"}
            </TableCell>
            <TableCell className="text-right" data-numeric>
              {team.member_count}
            </TableCell>
            <TableCell className="hidden max-w-80 truncate text-muted-foreground lg:table-cell">
              {team.description ?? "—"}
            </TableCell>
            <TableCell>
              <StatusBadge status={team.status} />
            </TableCell>
            <TableCell>
              <RowActions
                viewHref={`/equipes/${team.id}`}
                items={
                  writable
                    ? statusMenuItems({
                        status: team.status,
                        noun: "cette équipe",
                        activate: setTeamStatus.bind(null, team.id, "actif"),
                        deactivate: setTeamStatus.bind(
                          null,
                          team.id,
                          "inactif",
                        ),
                        deactivateHint:
                          "Ses membres seront libérés et elle ne pourra plus servir aux nouvelles affectations.",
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
