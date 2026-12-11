import Link from "next/link"
import { Archive, Plus, UserCheck, UserX, Users } from "lucide-react"

import { DataTableShell } from "@/components/shared/data-table-shell"
import { FormSheetTrigger } from "./employee-sheet"
import { ListToolbar } from "@/components/shared/list-toolbar"
import { PageHeader } from "@/components/shared/page-header"
import { PersonAvatar } from "@/components/shared/person-avatar"
import { RowActions } from "@/components/shared/row-actions"
import { StatusBadge } from "@/components/shared/status-badge"
import { TableCell, TableRow } from "@/components/ui/table"
import { EMPLOYEE_STATUSES, JOB_FUNCTIONS, toOptions } from "@/config/labels"
import { canWrite } from "@/config/permissions"
import { requireModule } from "@/lib/auth"
import { listEmployees } from "@/lib/data/employees"
import { formatDate } from "@/lib/format"
import { PAGE_SIZE } from "@/lib/list"
import { setEmployeeStatus } from "./actions"

export const metadata = { title: "Personnel" }

const columns = [
  { key: "employe", label: "Employé", sort: "last_name" },
  { key: "matricule", label: "Matricule", sort: "matricule" },
  { key: "telephone", label: "Téléphone", className: "hidden md:table-cell" },
  { key: "fonction", label: "Fonction", className: "hidden lg:table-cell" },
  {
    key: "recrutement",
    label: "Date de recrutement",
    className: "hidden xl:table-cell",
    sort: "hire_date",
  },
  { key: "statut", label: "Statut", sort: "status" },
  {
    key: "actions",
    label: <span className="sr-only">Actions</span>,
    className: "w-12",
  },
]

function statusActions(employee) {
  const items = []
  if (employee.status !== "actif") {
    items.push({
      label: "Réactiver",
      icon: <UserCheck />,
      action: setEmployeeStatus.bind(null, employee.id, "actif"),
      confirm: {
        title: "Réactiver cet employé ?",
        description: "Il pourra de nouveau recevoir des affectations.",
      },
    })
  }
  if (employee.status === "actif") {
    items.push({
      label: "Désactiver",
      icon: <UserX />,
      action: setEmployeeStatus.bind(null, employee.id, "inactif"),
      confirm: {
        title: "Désactiver cet employé ?",
        description:
          "Il ne pourra plus recevoir d'affectation et quittera son équipe. Ses affectations en cours doivent être clôturées avant.",
      },
    })
  }
  if (employee.status !== "archive") {
    items.push({
      label: "Archiver",
      icon: <Archive />,
      action: setEmployeeStatus.bind(null, employee.id, "archive"),
      confirm: {
        title: "Archiver cet employé ?",
        description:
          "Sa fiche et son historique sont conservés, mais il n'apparaît plus dans la liste par défaut.",
        destructive: true,
      },
    })
  }
  return items
}

export default async function PersonnelPage({ searchParams }) {
  const user = await requireModule("/personnel")
  const params = await searchParams
  const { rows, total, page } = await listEmployees(params)
  const writable = canWrite(user.role, "/personnel")

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Personnel"
        actions={
          writable && (
            <FormSheetTrigger label="Nouvel employé" icon={<Plus />} />
          )
        }
      />
      <DataTableShell
        columns={columns}
        rows={rows}
        total={total}
        page={page}
        pageSize={PAGE_SIZE}
        defaultSort="last_name"
        toolbar={
          <ListToolbar
            searchPlaceholder="Rechercher par nom ou matricule"
            filters={[
              {
                param: "status",
                label: "Statut",
                allLabel: "Actifs et inactifs",
                options: toOptions(EMPLOYEE_STATUSES),
              },
              {
                param: "fonction",
                label: "Fonction",
                allLabel: "Toutes les fonctions",
                options: toOptions(JOB_FUNCTIONS),
              },
            ]}
          />
        }
        empty={{
          icon: Users,
          title:
            params.q || params.status || params.fonction
              ? "Aucun résultat"
              : "Aucun employé enregistré",
          description:
            "Les employés ajoutés apparaîtront ici avec leur matricule, leur fonction et leur statut.",
        }}
        renderRow={(employee) => (
          <TableRow key={employee.id}>
            <TableCell>
              <Link
                href={`/personnel/${employee.id}`}
                className="flex items-center gap-2.5 font-medium hover:underline"
              >
                <PersonAvatar person={employee} url={employee.photo_url} />
                <span className="truncate">
                  {employee.last_name} {employee.first_name}
                </span>
              </Link>
            </TableCell>
            <TableCell data-numeric>{employee.matricule}</TableCell>
            <TableCell className="hidden md:table-cell">
              {employee.phone ?? "—"}
            </TableCell>
            <TableCell className="hidden lg:table-cell">
              {JOB_FUNCTIONS[employee.job_function]}
            </TableCell>
            <TableCell className="hidden xl:table-cell" data-numeric>
              {formatDate(employee.hire_date)}
            </TableCell>
            <TableCell>
              <StatusBadge status={employee.status} />
            </TableCell>
            <TableCell>
              <RowActions
                viewHref={`/personnel/${employee.id}`}
                items={writable ? statusActions(employee) : []}
              />
            </TableCell>
          </TableRow>
        )}
      />
    </div>
  )
}
