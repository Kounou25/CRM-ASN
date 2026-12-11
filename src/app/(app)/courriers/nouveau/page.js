import { BackLink } from "@/components/shared/back-link"
import { PageHeader } from "@/components/shared/page-header"
import { DEFAULT_CLOSING, DEFAULT_SALUTATION } from "@/config/letters"
import { requireRole } from "@/lib/auth"
import { quoteClientOptions } from "@/lib/data/quotes"
import { getCompanySettings } from "@/lib/data/settings"
import { todayLocal } from "@/lib/format"
import { LetterForm } from "../letter-form"

export const metadata = { title: "Nouveau courrier" }

export default async function NewLetterPage({ searchParams }) {
  const user = await requireRole("admin", "operations")
  const { client } = await searchParams
  const [clients, company] = await Promise.all([
    quoteClientOptions(),
    getCompanySettings(),
  ])
  return (
    <div className="flex flex-col gap-4">
      <BackLink href="/courriers">Courriers</BackLink>
      <PageHeader title="Nouveau courrier" />
      <LetterForm
        clients={clients}
        defaults={{
          letter_date: todayLocal(),
          place: company?.city ?? "",
          salutation: DEFAULT_SALUTATION,
          closing: DEFAULT_CLOSING,
          signatory_name: user.full_name ?? "",
        }}
        defaultClientId={
          clients.some((c) => c.value === client) ? client : undefined
        }
      />
    </div>
  )
}
