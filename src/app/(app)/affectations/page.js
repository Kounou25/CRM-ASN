import Link from "next/link"
import { CalendarDays, Plus, UserRoundX } from "lucide-react"

import { DataTableShell } from "@/components/shared/data-table-shell"
import { ListToolbar } from "@/components/shared/list-toolbar"
import { PageHeader } from "@/components/shared/page-header"
import { PeriodFilter } from "@/components/shared/period-filter"
import { StatusBadge } from "@/components/shared/status-badge"
import { UrlTabs } from "@/components/shared/url-tabs"
import { TableCell, TableRow } from "@/components/ui/table"
import { JOB_FUNCTIONS } from "@/config/labels"
import { canWrite } from "@/config/permissions"
import { requireModule } from "@/lib/auth"
import { listAssignments, unassignedEmployees } from "@/lib/data/assignments"
import { clientOptions } from "@/lib/data/clients"
import { employeeOptions } from "@/lib/data/employees"
import { siteOptions } from "@/lib/data/sites"
import { teamOptions } from "@/lib/data/teams"
import { formatDate, formatTimeRange } from "@/lib/format"
import { PAGE_SIZE } from "@/lib/list"
import { AssignmentActions } from "./assignment-actions"
import { AssignmentSheet } from "./assignment-form"

export const metadata = { title: "Affectations" }

const TABS = [
  { value: "en_cours", label: "En cours" },
  { value: "programmee", label: "Programmées" },
  { value: "terminee", label: "Terminées" },
  { value: "toutes", label: "Toutes" },
  { value: "non_affectes", label: "Agents non affectés" },
]

function columns(writable) {
  return [
    { key: "agent", label: "Agent", sort: "last_name" },
    { key: "site", label: "Site", sort: "site_name" },
    { key: "client", label: "Client", className: "hidden lg:table-cell" },
    { key: "equipe", label: "Équipe", className: "hidden xl:table-cell" },
    {
      key: "debut",
      label: "Début",
      className: "hidden md:table-cell",
      sort: "start_date",
    },
    {
      key: "fin",
      label: "Fin",
      className: "hidden md:table-cell",
      sort: "end_date",
    },
    { key: "horaires", label: "Horaires", className: "hidden lg:table-cell" },
    { key: "statut", label: "Statut" },
    ...(writable
      ? [
          {
            key: "actions",
            label: <span className="sr-only">Actions</span>,
            className: "w-12",
          },
        ]
      : []),
  ]
}

async function UnassignedList() {
  const rows = await unassignedEmployees()
  return (
    <DataTableShell
      columns={[
        { key: "agent", label: "Employé actif sans affectation en cours" },
        { key: "matricule", label: "Matricule" },
        {
          key: "fonction",
          label: "Fonction",
          className: "hidden md:table-cell",
        },
        {
          key: "telephone",
          label: "Téléphone",
          className: "hidden md:table-cell",
        },
      ]}
      rows={rows}
      empty={{
        icon: UserRoundX,
        title: "Tous les employés actifs sont affectés",
      }}
      renderRow={(e) => (
        <TableRow key={e.id}>
          <TableCell>
            <Link
              href={`/personnel/${e.id}`}
              className="font-medium hover:underline"
            >
              {e.last_name} {e.first_name}
            </Link>
          </TableCell>
          <TableCell data-numeric>{e.matricule}</TableCell>
          <TableCell className="hidden md:table-cell">
            {JOB_FUNCTIONS[e.job_function]}
          </TableCell>
          <TableCell className="hidden md:table-cell">
            {e.phone ?? "—"}
          </TableCell>
        </TableRow>
      )}
    />
  )
}

export default async function AffectationsPage({ searchParams }) {
  const user = await requireModule("/affectations")
  const params = await searchParams
  const writable = canWrite(user.role, "/affectations")
  const view = TABS.some((t) => t.value === params.vue)
    ? params.vue
    : "en_cours"

  const [
    allSites,
    clients,
    allEmployees,
    allTeams,
    activeSites,
    activeTeams,
    activeEmployees,
  ] = await Promise.all([
    siteOptions({ activeOnly: false }),
    clientOptions({ activeOnly: false }),
    employeeOptions({ activeOnly: false }),
    teamOptions({ activeOnly: false }),
    writable ? siteOptions() : [],
    writable ? teamOptions() : [],
    writable ? employeeOptions() : [],
  ])

  const formProps = {
    sites: activeSites,
    teams: activeTeams,
    employees: activeEmployees,
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Affectations"
        actions={
          writable && (
            <AssignmentSheet
              {...formProps}
              label="Nouvelle affectation"
              icon={<Plus />}
            />
          )
        }
      />
      <UrlTabs value={view} tabs={TABS} />
      {view === "non_affectes" ? (
        <UnassignedList />
      ) : (
        <AssignmentTable
          params={params}
          writable={writable}
          formProps={formProps}
          filters={{ allSites, clients, allEmployees, allTeams }}
        />
      )}
    </div>
  )
}

async function AssignmentTable({ params, writable, formProps, filters }) {
  const { rows, total, page } = await listAssignments(params)
  const hasFilters =
    params.q ||
    params.site ||
    params.client ||
    params.agent ||
    params.team ||
    params.du ||
    params.au

  return (
    <DataTableShell
      columns={columns(writable)}
      rows={rows}
      total={total}
      page={page}
      pageSize={PAGE_SIZE}
      defaultSort="start_date"
      toolbar={
        <ListToolbar
          searchPlaceholder="Rechercher un agent ou un site"
          filters={[
            {
              param: "site",
              label: "Site",
              allLabel: "Tous les sites",
              options: filters.allSites,
            },
            {
              param: "client",
              label: "Client",
              allLabel: "Tous les clients",
              options: filters.clients,
            },
            {
              param: "agent",
              label: "Agent",
              allLabel: "Tous les agents",
              options: filters.allEmployees,
            },
            {
              param: "team",
              label: "Équipe",
              allLabel: "Toutes les équipes",
              options: filters.allTeams,
            },
          ]}
        >
          <PeriodFilter />
        </ListToolbar>
      }
      empty={{
        icon: CalendarDays,
        title: hasFilters ? "Aucun résultat" : "Aucune affectation",
        description:
          "Les affectations relient des employés actifs à des sites actifs, sur une période et des horaires donnés.",
      }}
      renderRow={(a) => (
        <TableRow key={a.id}>
          <TableCell>
            <Link
              href={`/personnel/${a.employee_id}`}
              className="font-medium hover:underline"
            >
              {a.last_name} {a.first_name}
            </Link>
            <span className="block text-xs text-muted-foreground" data-numeric>
              {a.matricule}
            </span>
          </TableCell>
          <TableCell>
            <Link href={`/sites/${a.site_id}`} className="hover:underline">
              {a.site_name}
            </Link>
          </TableCell>
          <TableCell className="hidden lg:table-cell">
            {a.client_name}
          </TableCell>
          <TableCell className="hidden xl:table-cell">
            {a.team_name ?? "—"}
          </TableCell>
          <TableCell className="hidden md:table-cell" data-numeric>
            {formatDate(a.start_date)}
          </TableCell>
          <TableCell className="hidden md:table-cell" data-numeric>
            {a.end_date ? formatDate(a.end_date) : "Sans échéance"}
          </TableCell>
          <TableCell className="hidden lg:table-cell" data-numeric>
            {formatTimeRange(a.start_time, a.end_time)}
          </TableCell>
          <TableCell>
            <StatusBadge status={a.status} />
          </TableCell>
          {writable && (
            <TableCell>
              <AssignmentActions assignment={a} {...formProps} />
            </TableCell>
          )}
        </TableRow>
      )}
    />
  )
}
