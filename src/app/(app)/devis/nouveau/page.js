import { BackLink } from "@/components/shared/back-link"
import { PageHeader } from "@/components/shared/page-header"
import { requireRole } from "@/lib/auth"
import { quoteClientOptions } from "@/lib/data/quotes"
import { todayLocal } from "@/lib/format"
import { QuoteForm } from "../quote-form"

export const metadata = { title: "Nouveau devis" }

export default async function NewQuotePage({ searchParams }) {
  await requireRole("admin", "operations")
  const { client } = await searchParams
  const clients = await quoteClientOptions()
  return (
    <div className="flex flex-col gap-4">
      <BackLink href="/devis">Devis</BackLink>
      <PageHeader title="Nouveau devis" />
      <QuoteForm
        clients={clients}
        today={todayLocal()}
        defaultClientId={
          clients.some((c) => c.value === client) ? client : undefined
        }
      />
    </div>
  )
}
