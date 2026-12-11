import Link from "next/link"
import { notFound } from "next/navigation"
import { Pencil, Send, TriangleAlert } from "lucide-react"

import { BackLink } from "@/components/shared/back-link"
import { DetailGrid, Section } from "@/components/shared/detail-grid"
import { StatusBadge } from "@/components/shared/status-badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { canAccess } from "@/config/permissions"
import { requireModule } from "@/lib/auth"
import { getQuote } from "@/lib/data/quotes"
import {
  formatAmount,
  formatDate,
  formatDateTime,
  formatNumber,
  todayLocal,
} from "@/lib/format"
import { QuoteDownloadButton } from "../download-button"
import { QuoteActions } from "../quote-actions"

export const metadata = { title: "Devis" }

export default async function QuotePage({ params }) {
  const user = await requireModule("/devis")
  const { id } = await params
  const quote = await getQuote(id)
  if (!quote) notFound()

  const overdue = quote.status === "envoye" && quote.valid_until < todayLocal()

  return (
    <div className="flex flex-col gap-4">
      <BackLink href="/devis">Devis</BackLink>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight">
              {quote.reference}
            </h1>
            <StatusBadge status={quote.status} />
          </div>
          <p className="text-sm text-muted-foreground">{quote.title}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <QuoteDownloadButton quoteId={quote.id} reference={quote.reference} />
          {canAccess(user.role, "/mails") && (
            <Button variant="outline" asChild>
              <Link href={`/mails/nouveau?devis=${quote.id}`}>
                <Send />
                Envoyer par mail
              </Link>
            </Button>
          )}
          {quote.status === "brouillon" && (
            <Button variant="outline" asChild>
              <Link href={`/devis/${quote.id}/modifier`}>
                <Pencil />
                Modifier
              </Link>
            </Button>
          )}
        </div>
      </div>

      {overdue && (
        <Alert>
          <TriangleAlert />
          <AlertDescription>
            La date de validité est dépassée sans réponse du client. Vous pouvez
            marquer ce devis comme expiré.
          </AlertDescription>
        </Alert>
      )}

      <QuoteActions quote={{ id: quote.id, status: quote.status }} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Client">
          <DetailGrid
            items={[
              {
                label: "Client",
                value: quote.client ? (
                  <Link
                    href={`/clients/${quote.client.id}`}
                    className="text-primary hover:underline"
                  >
                    {quote.client_name}
                  </Link>
                ) : (
                  <>
                    {quote.client_name}
                    <span className="block text-xs text-muted-foreground">
                      Saisi directement sur le devis
                    </span>
                  </>
                ),
              },
              { label: "À l'attention de", value: quote.client_contact },
              { label: "Téléphone", value: quote.client_phone },
              { label: "Email", value: quote.client_email },
              { label: "Adresse", value: quote.client_address, wide: true },
            ]}
          />
        </Section>
        <Section title="Devis">
          <DetailGrid
            items={[
              { label: "Date du devis", value: formatDate(quote.issue_date) },
              {
                label: "Valable jusqu'au",
                value: formatDate(quote.valid_until),
              },
              {
                label: "Envoyé le",
                value: quote.sent_at ? formatDateTime(quote.sent_at) : null,
              },
              {
                label: "Réponse le",
                value: quote.decided_at
                  ? formatDateTime(quote.decided_at)
                  : null,
              },
            ]}
          />
        </Section>
      </div>

      {quote.intro && (
        <Section title="Texte d'introduction">
          <p className="text-sm whitespace-pre-line">{quote.intro}</p>
        </Section>
      )}

      <Section title="Lignes du devis" flush>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Désignation</TableHead>
              <TableHead className="text-right">Quantité</TableHead>
              <TableHead className="hidden text-right md:table-cell">
                Prix unitaire
              </TableHead>
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {quote.lines.map((line) => (
              <TableRow key={line.id}>
                <TableCell className="whitespace-pre-line">
                  {line.description}
                </TableCell>
                <TableCell className="text-right" data-numeric>
                  {formatNumber(line.quantity)}
                  {line.unit && ` ${line.unit}`}
                </TableCell>
                <TableCell
                  className="hidden text-right md:table-cell"
                  data-numeric
                >
                  {formatAmount(line.unit_price)}
                </TableCell>
                <TableCell className="text-right" data-numeric>
                  {formatAmount(line.line_total)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={3} className="hidden md:table-cell">
                Total HT
              </TableCell>
              <TableCell colSpan={2} className="md:hidden">
                Total HT
              </TableCell>
              <TableCell className="text-right" data-numeric>
                {formatAmount(quote.subtotal)}
              </TableCell>
            </TableRow>
            {quote.vat_enabled && (
              <TableRow>
                <TableCell colSpan={3} className="hidden md:table-cell">
                  TVA {formatNumber(quote.vat_rate)} %
                </TableCell>
                <TableCell colSpan={2} className="md:hidden">
                  TVA {formatNumber(quote.vat_rate)} %
                </TableCell>
                <TableCell className="text-right" data-numeric>
                  {formatAmount(quote.vat_amount)}
                </TableCell>
              </TableRow>
            )}
            <TableRow className="font-semibold">
              <TableCell colSpan={3} className="hidden md:table-cell">
                {quote.vat_enabled ? "Total TTC" : "Total"}
              </TableCell>
              <TableCell colSpan={2} className="md:hidden">
                {quote.vat_enabled ? "Total TTC" : "Total"}
              </TableCell>
              <TableCell className="text-right" data-numeric>
                {formatAmount(quote.total)}
              </TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </Section>

      {(quote.terms || quote.notes) && (
        <div className="grid gap-4 lg:grid-cols-2">
          {quote.terms && (
            <Section title="Conditions et mentions">
              <p className="text-sm whitespace-pre-line">{quote.terms}</p>
            </Section>
          )}
          {quote.notes && (
            <Section title="Notes internes">
              <p className="text-sm whitespace-pre-line">{quote.notes}</p>
            </Section>
          )}
        </div>
      )}
    </div>
  )
}
