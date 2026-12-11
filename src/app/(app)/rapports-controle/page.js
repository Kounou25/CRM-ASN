import Link from "next/link"
import { ClipboardList, Plus } from "lucide-react"

import { DataTableShell } from "@/components/shared/data-table-shell"
import { ListToolbar } from "@/components/shared/list-toolbar"
import { PageHeader } from "@/components/shared/page-header"
import { PeriodFilter } from "@/components/shared/period-filter"
import { Button } from "@/components/ui/button"
import { TableCell, TableRow } from "@/components/ui/table"
import { canWrite } from "@/config/permissions"
import { requireModule } from "@/lib/auth"
import { employeeOptions } from "@/lib/data/employees"
import { listReports } from "@/lib/data/reports"
import { siteOptions } from "@/lib/data/sites"
import { formatDateTime } from "@/lib/format"
import { PAGE_SIZE } from "@/lib/list"
import { cn } from "@/lib/utils"

export const metadata = { title: "Rapports de contrôle" }

const columns = [
  { key: "date", label: "Date du contrôle", sort: "controlled_at" },
  { key: "site", label: "Site" },
  { key: "controleur", label: "Contrôleur", className: "hidden md:table-cell" },
  {
    key: "attendus",
    label: "Attendus",
    className: "hidden lg:table-cell text-right",
  },
  {
    key: "presents",
    label: "Présents",
    className: "hidden sm:table-cell text-right",
  },
  {
    key: "absents",
    label: "Absents",
    className: "hidden sm:table-cell text-right",
  },
  {
    key: "retards",
    label: "En retard",
    className: "hidden lg:table-cell text-right",
  },
]

export default async function RapportsControlePage({ searchParams }) {
  const user = await requireModule("/rapports-controle")
  const params = await searchParams
  const [{ rows, total, page }, sites, controllers] = await Promise.all([
    listReports(params),
    siteOptions({ activeOnly: false }),
    employeeOptions({ activeOnly: false }),
  ])

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Rapports de contrôle"
        actions={
          canWrite(user.role, "/rapports-controle") && (
            <Button asChild>
              <Link href="/rapports-controle/nouveau">
                <Plus />
                Nouveau rapport
              </Link>
            </Button>
          )
        }
      />
      <DataTableShell
        columns={columns}
        rows={rows}
        total={total}
        page={page}
        pageSize={PAGE_SIZE}
        defaultSort="controlled_at"
        toolbar={
          <ListToolbar
            filters={[
              {
                param: "site",
                label: "Site",
                allLabel: "Tous les sites",
                options: sites,
              },
              {
                param: "controleur",
                label: "Contrôleur",
                allLabel: "Tous les contrôleurs",
                options: controllers,
              },
            ]}
          >
            <PeriodFilter />
          </ListToolbar>
        }
        empty={{
          icon: ClipboardList,
          title:
            params.site || params.controleur || params.du || params.au
              ? "Aucun résultat"
              : "Aucun rapport de contrôle",
          description:
            "Lors de la saisie d'un rapport, les agents attendus sont préremplis à partir des affectations du site.",
        }}
        renderRow={(r) => (
          <TableRow key={r.id}>
            <TableCell data-numeric>
              <Link
                href={`/rapports-controle/${r.id}`}
                className="font-medium hover:underline"
              >
                {formatDateTime(r.controlled_at)}
              </Link>
            </TableCell>
            <TableCell>{r.site?.name}</TableCell>
            <TableCell className="hidden md:table-cell">
              {r.controller?.first_name} {r.controller?.last_name}
            </TableCell>
            <TableCell className="hidden text-right lg:table-cell" data-numeric>
              {r.expected}
            </TableCell>
            <TableCell className="hidden text-right sm:table-cell" data-numeric>
              {r.present}
            </TableCell>
            <TableCell
              className={cn(
                "hidden text-right sm:table-cell",
                r.absent > 0 && "text-destructive-text",
              )}
              data-numeric
            >
              {r.absent}
            </TableCell>
            <TableCell
              className={cn(
                "hidden text-right lg:table-cell",
                r.en_retard > 0 && "text-warning-text",
              )}
              data-numeric
            >
              {r.en_retard}
            </TableCell>
          </TableRow>
        )}
      />
    </div>
  )
}
