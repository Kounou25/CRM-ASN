import { notFound, redirect } from "next/navigation"

import { BackLink } from "@/components/shared/back-link"
import { PageHeader } from "@/components/shared/page-header"
import { requireRole } from "@/lib/auth"
import { employeeOptions } from "@/lib/data/employees"
import { getReport } from "@/lib/data/reports"
import { siteOptions } from "@/lib/data/sites"
import { ReportForm } from "../../report-form"

export const metadata = { title: "Modifier le rapport" }

export default async function EditReportPage({ params }) {
  const user = await requireRole("admin", "operations")
  const { id } = await params
  const [report, sites, employees] = await Promise.all([
    getReport(id),
    siteOptions({ activeOnly: false }),
    employeeOptions({ activeOnly: false }),
  ])
  if (!report) notFound()
  if (user.role !== "admin" && report.created_by !== user.id)
    redirect("/acces-refuse")

  return (
    <div className="flex flex-col gap-4">
      <BackLink href={`/rapports-controle/${id}`}>Retour au rapport</BackLink>
      <PageHeader title="Modifier le rapport de contrôle" />
      <ReportForm report={report} sites={sites} employees={employees} />
    </div>
  )
}
