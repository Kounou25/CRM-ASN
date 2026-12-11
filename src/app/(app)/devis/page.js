import Link from "next/link"
import { FileText, Plus } from "lucide-react"

import { DataTableShell } from "@/components/shared/data-table-shell"
import { ListToolbar } from "@/components/shared/list-toolbar"
import { PageHeader } from "@/components/shared/page-header"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { TableCell, TableRow } from "@/components/ui/table"
import { QUOTE_STATUSES, toOptions } from "@/config/labels"
import { requireModule } from "@/lib/auth"
import { clientOptions } from "@/lib/data/clients"
import { listQuotes } from "@/lib/data/quotes"
import { formatAmount, formatDate, todayLocal } from "@/lib/format"
import { PAGE_SIZE } from "@/lib/list"
import { QuoteDownloadIcon } from "./download-button"

export const metadata = { title: "Devis" }

const columns = [
  { key: "reference", label: "Numéro", sort: "reference" },
  { key: "objet", label: "Objet et client" },
  {
    key: "date",
    label: "Date",
    className: "hidden md:table-cell",
    sort: "issue_date",
  },
  {
    key: "validite",
    label: "Valable jusqu'au",
    className: "hidden lg:table-cell",
    sort: "valid_until",
  },
  {
    key: "total",
    label: "Montant",
    className: "hidden sm:table-cell text-right",
    sort: "total",
  },
  { key: "statut", label: "Statut" },
  {
    key: "pdf",
    label: <span className="sr-only">Télécharger</span>,
    className: "w-12",
  },
]

export default async function DevisPage({ searchParams }) {
  await requireModule("/devis")
  const params = await searchParams
  const [{ rows, total, page }, clients] = await Promise.all([
    listQuotes(params),
    clientOptions({ activeOnly: false }),
  ])
  const today = todayLocal()

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Devis"
        actions={
          <Button asChild>
            <Link href="/devis/nouveau">
              <Plus />
              Nouveau devis
            </Link>
          </Button>
        }
      />
      <DataTableShell
        columns={columns}
        rows={rows}
        total={total}
        page={page}
        pageSize={PAGE_SIZE}
        defaultSort="issue_date"
        toolbar={
          <ListToolbar
            searchPlaceholder="Rechercher par numéro, objet ou client"
            filters={[
              {
                param: "status",
                label: "Statut",
                allLabel: "Tous les statuts",
                options: toOptions(QUOTE_STATUSES),
              },
              {
                param: "client",
                label: "Client",
                allLabel: "Tous les clients",
                options: clients,
              },
            ]}
          />
        }
        empty={{
          icon: FileText,
          title:
            params.q || params.status || params.client
              ? "Aucun résultat"
              : "Aucun devis",
          description:
            "Créez un devis pour proposer une prestation à un client.",
        }}
        renderRow={(quote) => {
          const overdue = quote.status === "envoye" && quote.valid_until < today
          return (
            <TableRow key={quote.id}>
              <TableCell>
                <Link
                  href={`/devis/${quote.id}`}
                  className="font-medium hover:underline"
                >
                  {quote.reference}
                </Link>
              </TableCell>
              <TableCell className="max-w-72 whitespace-normal">
                <span className="block truncate">{quote.title}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {quote.client_name}
                </span>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                {formatDate(quote.issue_date)}
              </TableCell>
              <TableCell className="hidden lg:table-cell">
                <span className={overdue ? "text-warning-text" : undefined}>
                  {formatDate(quote.valid_until)}
                </span>
              </TableCell>
              <TableCell
                className="hidden text-right sm:table-cell"
                data-numeric
              >
                {formatAmount(quote.total)}
              </TableCell>
              <TableCell>
                <StatusBadge status={quote.status} />
              </TableCell>
              <TableCell>
                <QuoteDownloadIcon
                  quoteId={quote.id}
                  reference={quote.reference}
                />
              </TableCell>
            </TableRow>
          )
        }}
      />
    </div>
  )
}
