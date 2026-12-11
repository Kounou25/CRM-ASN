import Link from "next/link"
import { Mail, Plus } from "lucide-react"

import { DataTableShell } from "@/components/shared/data-table-shell"
import { ListToolbar } from "@/components/shared/list-toolbar"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import { TableCell, TableRow } from "@/components/ui/table"
import { canWrite } from "@/config/permissions"
import { requireModule } from "@/lib/auth"
import { clientOptions } from "@/lib/data/clients"
import { listLetters } from "@/lib/data/letters"
import { formatDate } from "@/lib/format"
import { PAGE_SIZE } from "@/lib/list"
import { LetterDownloadIcon } from "./download-button"
import { LetterRowActions } from "./letter-row-actions"

export const metadata = { title: "Courriers" }

const columns = [
  { key: "reference", label: "Référence", sort: "reference" },
  { key: "objet", label: "Objet et destinataire" },
  {
    key: "date",
    label: "Date",
    className: "hidden md:table-cell",
    sort: "letter_date",
  },
  {
    key: "actions",
    label: <span className="sr-only">Actions</span>,
    className: "w-24",
  },
]

export default async function CourriersPage({ searchParams }) {
  const user = await requireModule("/courriers")
  const params = await searchParams
  const editable = canWrite(user.role, "/courriers")
  const [{ rows, total, page }, clients] = await Promise.all([
    listLetters(params),
    clientOptions({ activeOnly: false }),
  ])

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Courriers"
        actions={
          editable && (
            <Button asChild>
              <Link href="/courriers/nouveau">
                <Plus />
                Nouveau courrier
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
        defaultSort="letter_date"
        toolbar={
          <ListToolbar
            searchPlaceholder="Rechercher par référence, objet ou destinataire"
            filters={[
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
          icon: Mail,
          title:
            params.q || params.client ? "Aucun résultat" : "Aucun courrier",
          description: "Rédigez un courrier pour l'envoyer en PDF.",
        }}
        renderRow={(letter) => (
          <TableRow key={letter.id}>
            <TableCell>
              <Link
                href={`/courriers/${letter.id}`}
                className="font-medium hover:underline"
              >
                {letter.reference}
              </Link>
            </TableCell>
            <TableCell className="max-w-80 whitespace-normal">
              <Link
                href={`/courriers/${letter.id}`}
                className="block truncate hover:underline"
              >
                {letter.subject}
              </Link>
              <span className="block truncate text-xs text-muted-foreground">
                {letter.recipient_name}
              </span>
            </TableCell>
            <TableCell className="hidden md:table-cell">
              {formatDate(letter.letter_date)}
            </TableCell>
            <TableCell>
              <div className="flex justify-end gap-1">
                <LetterDownloadIcon
                  letterId={letter.id}
                  reference={letter.reference}
                />
                <LetterRowActions letter={letter} canEdit={editable} />
              </div>
            </TableCell>
          </TableRow>
        )}
      />
    </div>
  )
}
