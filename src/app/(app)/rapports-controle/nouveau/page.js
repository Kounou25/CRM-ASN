import { BackLink } from "@/components/shared/back-link"
import { PageHeader } from "@/components/shared/page-header"
import { requireRole } from "@/lib/auth"
import { employeeOptions } from "@/lib/data/employees"
import { siteOptions } from "@/lib/data/sites"
import { ReportForm } from "../report-form"

export const metadata = { title: "Nouveau rapport de contrôle" }

export default async function NewReportPage() {
  await requireRole("admin", "operations")
  const [sites, employees] = await Promise.all([
    siteOptions({ activeOnly: false }),
    employeeOptions(),
  ])
  return (
    <div className="flex flex-col gap-4">
      <BackLink href="/rapports-controle">Rapports de contrôle</BackLink>
      <PageHeader title="Nouveau rapport de contrôle" />
      <ReportForm sites={sites} employees={employees} />
    </div>
  )
}
