import { notFound, redirect } from "next/navigation"

import { BackLink } from "@/components/shared/back-link"
import { PageHeader } from "@/components/shared/page-header"
import { requireRole } from "@/lib/auth"
import { getQuote, quoteClientOptions } from "@/lib/data/quotes"
import { todayLocal } from "@/lib/format"
import { QuoteForm } from "../../quote-form"

export const metadata = { title: "Modifier le devis" }

export default async function EditQuotePage({ params }) {
  await requireRole("admin", "operations")
  const { id } = await params
  const quote = await getQuote(id)
  if (!quote) notFound()
  if (quote.status !== "brouillon") redirect(`/devis/${id}`)

  const clients = await quoteClientOptions()
  // Le client lié reste proposé même s'il a été désactivé depuis.
  if (quote.client && !clients.some((c) => c.value === quote.client.id))
    clients.unshift({ value: quote.client.id, label: quote.client.name })
  return (
    <div className="flex flex-col gap-4">
      <BackLink href={`/devis/${id}`}>{quote.reference}</BackLink>
      <PageHeader title={`Modifier le devis ${quote.reference}`} />
      <QuoteForm quote={quote} clients={clients} today={todayLocal()} />
    </div>
  )
}
