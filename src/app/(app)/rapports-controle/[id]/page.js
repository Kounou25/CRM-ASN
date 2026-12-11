import Link from "next/link"
import { notFound } from "next/navigation"
import { Pencil, Trash2 } from "lucide-react"

import { BackLink } from "@/components/shared/back-link"
import { ConfirmAction } from "@/components/shared/confirm-action"
import {
  DetailGrid,
  Section,
  SectionEmpty,
} from "@/components/shared/detail-grid"
import { PhotoGallery } from "@/components/shared/photo-gallery"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { requireModule } from "@/lib/auth"
import { getReport } from "@/lib/data/reports"
import { formatDateTime } from "@/lib/format"
import { deleteReport, deleteReportPhoto } from "../actions"
import { DeleteRedirect } from "./delete-redirect"

export const metadata = { title: "Rapport de contrôle" }

const ORDER = { absent: 0, en_retard: 1, present: 2 }

export default async function ReportPage({ params }) {
  const user = await requireModule("/rapports-controle")
  const { id } = await params
  const report = await getReport(id)
  if (!report) notFound()

  const editable = user.role === "admin" || report.created_by === user.id
  const counts = { present: 0, absent: 0, en_retard: 0 }
  report.agents.forEach((a) => (counts[a.presence] += 1))
  const agents = [...report.agents].sort(
    (a, b) => ORDER[a.presence] - ORDER[b.presence],
  )

  return (
    <div className="flex flex-col gap-4">
      <BackLink href="/rapports-controle">Rapports de contrôle</BackLink>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">
            Contrôle du {formatDateTime(report.controlled_at)}
          </h1>
          <p className="text-sm text-muted-foreground">
            <Link
              href={`/sites/${report.site.id}`}
              className="text-primary hover:underline"
            >
              {report.site.name}
            </Link>{" "}
            · {report.site.client?.name}
          </p>
        </div>
        {editable && (
          <div className="flex gap-2">
            {user.role === "admin" && (
              <DeleteRedirect>
                <ConfirmAction
                  title="Supprimer ce rapport ?"
                  description="Le rapport, ses agents et ses photos seront supprimés définitivement."
                  confirmLabel="Supprimer"
                  destructive
                  action={deleteReport.bind(null, report.id)}
                  trigger={
                    <Button variant="outline">
                      <Trash2 />
                      Supprimer
                    </Button>
                  }
                />
              </DeleteRedirect>
            )}
            <Button asChild>
              <Link href={`/rapports-controle/${report.id}/modifier`}>
                <Pencil />
                Modifier
              </Link>
            </Button>
          </div>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-4">
        {[
          ["Agents attendus", report.agents.length, ""],
          ["Présents", counts.present, "text-success-text"],
          [
            "Absents",
            counts.absent,
            counts.absent ? "text-destructive-text" : "",
          ],
          [
            "En retard",
            counts.en_retard,
            counts.en_retard ? "text-warning-text" : "",
          ],
        ].map(([label, value, tone]) => (
          <div key={label} className="bg-card p-4">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className={`text-xl font-semibold ${tone}`} data-numeric>
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <Section title="Informations du contrôle">
        <DetailGrid
          items={[
            {
              label: "Superviseur ou contrôleur",
              value: `${report.controller.first_name} ${report.controller.last_name} (${report.controller.matricule})`,
            },
            {
              label: "Date et heure",
              value: formatDateTime(report.controlled_at),
            },
            { label: "Observations", value: report.notes, wide: true },
          ]}
        />
      </Section>

      <Section title="Agents attendus" flush>
        {agents.length === 0 ? (
          <SectionEmpty>Aucun agent.</SectionEmpty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Agent</TableHead>
                <TableHead>Présence</TableHead>
                <TableHead className="hidden md:table-cell">Remarque</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {agents.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>
                    <Link
                      href={`/personnel/${a.employee.id}`}
                      className="font-medium hover:underline"
                    >
                      {a.employee.last_name} {a.employee.first_name}
                    </Link>
                    <span
                      className="ml-1.5 text-xs text-muted-foreground"
                      data-numeric
                    >
                      {a.employee.matricule}
                    </span>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={a.presence} />
                  </TableCell>
                  <TableCell className="hidden whitespace-normal md:table-cell">
                    {a.remark ?? "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>

      <Section title="Photos" flush>
        <PhotoGallery
          photos={report.photos}
          onDelete={
            editable ? deleteReportPhoto.bind(null, report.id) : undefined
          }
        />
      </Section>
    </div>
  )
}
