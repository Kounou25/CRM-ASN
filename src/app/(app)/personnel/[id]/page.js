import Link from "next/link"
import { notFound } from "next/navigation"
import { Archive, Pencil, UserCheck, UserX } from "lucide-react"

import { BackLink } from "@/components/shared/back-link"
import { ConfirmAction } from "@/components/shared/confirm-action"
import {
  DetailGrid,
  Section,
  SectionEmpty,
} from "@/components/shared/detail-grid"
import { PersonAvatar } from "@/components/shared/person-avatar"
import { StatusBadge } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { GENDERS, JOB_FUNCTIONS } from "@/config/labels"
import { canWrite } from "@/config/permissions"
import { requireModule } from "@/lib/auth"
import { getEmployee } from "@/lib/data/employees"
import { formatDate, formatTimeRange } from "@/lib/format"
import { setEmployeeStatus } from "../actions"
import { FormSheetTrigger } from "../employee-sheet"
import { EmployeeDocuments } from "./employee-documents"

export const metadata = { title: "Fiche employé" }

export default async function EmployeePage({ params }) {
  const user = await requireModule("/personnel")
  const { id } = await params
  const employee = await getEmployee(id)
  if (!employee) notFound()

  const writable = canWrite(user.role, "/personnel")
  const showDocuments = ["admin", "rh"].includes(user.role)
  const sites = [
    ...new Map(
      employee.assignments.map((a) => [a.site_id, a.site_name]),
    ).entries(),
  ]

  return (
    <div className="flex flex-col gap-4">
      <BackLink href="/personnel">Personnel</BackLink>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <PersonAvatar
            person={employee}
            url={employee.photo_url}
            className="size-12"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-lg font-semibold tracking-tight">
                {employee.last_name} {employee.first_name}
              </h1>
              <StatusBadge status={employee.status} />
            </div>
            <p className="text-sm text-muted-foreground">
              <span data-numeric>{employee.matricule}</span> ·{" "}
              {JOB_FUNCTIONS[employee.job_function]}
            </p>
          </div>
        </div>
        {writable && (
          <div className="flex flex-wrap gap-2">
            {employee.status === "actif" ? (
              <ConfirmAction
                title="Désactiver cet employé ?"
                description="Il ne pourra plus recevoir d'affectation et quittera son équipe. Ses affectations en cours ou programmées doivent être clôturées avant."
                confirmLabel="Désactiver"
                action={setEmployeeStatus.bind(null, employee.id, "inactif")}
                trigger={
                  <Button variant="outline">
                    <UserX />
                    Désactiver
                  </Button>
                }
              />
            ) : (
              <ConfirmAction
                title="Réactiver cet employé ?"
                description="Il pourra de nouveau recevoir des affectations."
                confirmLabel="Réactiver"
                action={setEmployeeStatus.bind(null, employee.id, "actif")}
                trigger={
                  <Button variant="outline">
                    <UserCheck />
                    Réactiver
                  </Button>
                }
              />
            )}
            {employee.status !== "archive" && (
              <ConfirmAction
                title="Archiver cet employé ?"
                description="Sa fiche et son historique sont conservés. Il n'apparaît plus dans la liste par défaut."
                confirmLabel="Archiver"
                destructive
                action={setEmployeeStatus.bind(null, employee.id, "archive")}
                trigger={
                  <Button variant="outline">
                    <Archive />
                    Archiver
                  </Button>
                }
              />
            )}
            <FormSheetTrigger
              employee={employee}
              label="Modifier"
              icon={<Pencil />}
            />
          </div>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Informations personnelles">
          <DetailGrid
            items={[
              { label: "Nom", value: employee.last_name },
              { label: "Prénom", value: employee.first_name },
              { label: "Sexe", value: GENDERS[employee.gender] },
              {
                label: "Date de naissance",
                value: employee.birth_date && formatDate(employee.birth_date),
              },
              { label: "Téléphone", value: employee.phone },
              { label: "Adresse", value: employee.address, wide: true },
            ]}
          />
        </Section>
        <Section title="Informations professionnelles">
          <DetailGrid
            items={[
              { label: "Matricule", value: employee.matricule },
              {
                label: "Fonction",
                value: JOB_FUNCTIONS[employee.job_function],
              },
              {
                label: "Date de recrutement",
                value: formatDate(employee.hire_date),
              },
              {
                label: "Équipe",
                value: employee.team && (
                  <Link
                    href={`/equipes/${employee.team.id}`}
                    className="text-primary hover:underline"
                  >
                    {employee.team.name}
                  </Link>
                ),
              },
              { label: "Observations", value: employee.notes, wide: true },
            ]}
          />
        </Section>
      </div>

      {showDocuments && (
        <EmployeeDocuments
          employeeId={employee.id}
          documents={employee.documents}
          writable={writable}
        />
      )}

      <Section
        title="Historique des affectations"
        description={
          sites.length > 0
            ? `${sites.length} ${sites.length > 1 ? "sites" : "site"} : ${sites.map(([, name]) => name).join(", ")}`
            : undefined
        }
        flush
      >
        {employee.assignments.length === 0 ? (
          <SectionEmpty>Aucune affectation pour cet employé.</SectionEmpty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Site</TableHead>
                <TableHead className="hidden md:table-cell">Client</TableHead>
                <TableHead>Période</TableHead>
                <TableHead className="hidden sm:table-cell">Horaires</TableHead>
                <TableHead>Statut</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {employee.assignments.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>
                    <Link
                      href={`/sites/${a.site_id}`}
                      className="font-medium hover:underline"
                    >
                      {a.site_name}
                    </Link>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {a.client_name}
                  </TableCell>
                  <TableCell data-numeric>
                    {formatDate(a.start_date)} au{" "}
                    {a.end_date ? formatDate(a.end_date) : "…"}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell" data-numeric>
                    {formatTimeRange(a.start_time, a.end_time)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={a.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>
      {employee.status === "archive" && (
        <Badge variant="neutral" className="w-fit">
          Archivé le {formatDate(employee.archived_at)}
        </Badge>
      )}
    </div>
  )
}
