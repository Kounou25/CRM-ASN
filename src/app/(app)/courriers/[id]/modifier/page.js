import { notFound } from "next/navigation"

import { BackLink } from "@/components/shared/back-link"
import { PageHeader } from "@/components/shared/page-header"
import { requireRole } from "@/lib/auth"
import { getLetter } from "@/lib/data/letters"
import { quoteClientOptions } from "@/lib/data/quotes"
import { LetterForm } from "../../letter-form"

export const metadata = { title: "Modifier le courrier" }

export default async function EditLetterPage({ params }) {
  await requireRole("admin", "operations")
  const { id } = await params
  const [letter, clients] = await Promise.all([
    getLetter(id),
    quoteClientOptions(),
  ])
  if (!letter) notFound()
  // Le client lié reste proposé même s'il a été désactivé depuis.
  if (letter.client && !clients.some((c) => c.value === letter.client.id))
    clients.unshift({ value: letter.client.id, label: letter.client.name })
  return (
    <div className="flex flex-col gap-4">
      <BackLink href={`/courriers/${id}`}>{letter.reference}</BackLink>
      <PageHeader title={`Modifier le courrier ${letter.reference}`} />
      <LetterForm letter={letter} clients={clients} />
    </div>
  )
}
