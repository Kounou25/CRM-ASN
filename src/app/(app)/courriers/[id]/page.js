import Link from "next/link"
import { notFound } from "next/navigation"
import { ExternalLink, Pencil, Send } from "lucide-react"

import { BackLink } from "@/components/shared/back-link"
import { DetailGrid, Section } from "@/components/shared/detail-grid"
import { FormattedText } from "@/components/shared/formatted-text"
import { Button } from "@/components/ui/button"
import { canAccess, canWrite } from "@/config/permissions"
import { requireModule } from "@/lib/auth"
import { getLetter } from "@/lib/data/letters"
import { formatDate, formatDateTime } from "@/lib/format"
import { LetterDownloadButton } from "../download-button"
import { LetterActions } from "../letter-actions"

export const metadata = { title: "Courrier" }

export default async function LetterPage({ params }) {
  const user = await requireModule("/courriers")
  const { id } = await params
  const letter = await getLetter(id)
  if (!letter) notFound()
  const editable = canWrite(user.role, "/courriers")

  return (
    <div className="flex flex-col gap-4">
      <BackLink href="/courriers">Courriers</BackLink>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-lg font-semibold tracking-tight">
            {letter.reference}
          </h1>
          <p className="text-sm text-muted-foreground">{letter.subject}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <LetterDownloadButton
            letterId={letter.id}
            reference={letter.reference}
          />
          <Button variant="outline" asChild>
            <a
              href={`/courriers/${letter.id}/pdf?apercu=1`}
              target="_blank"
              rel="noopener"
            >
              <ExternalLink />
              Ouvrir le PDF
            </a>
          </Button>
          {canAccess(user.role, "/mails") && (
            <Button variant="outline" asChild>
              <Link href={`/mails/nouveau?courrier=${letter.id}`}>
                <Send />
                Envoyer par mail
              </Link>
            </Button>
          )}
          {editable && (
            <>
              <Button variant="outline" asChild>
                <Link href={`/courriers/${letter.id}/modifier`}>
                  <Pencil />
                  Modifier
                </Link>
              </Button>
              <LetterActions letterId={letter.id} />
            </>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Destinataire">
          <DetailGrid
            items={[
              {
                label: "Destinataire",
                value: letter.client ? (
                  <Link
                    href={`/clients/${letter.client.id}`}
                    className="text-primary hover:underline"
                  >
                    {letter.recipient_name}
                  </Link>
                ) : (
                  letter.recipient_name
                ),
              },
              { label: "À l'attention de", value: letter.recipient_contact },
              { label: "Adresse", value: letter.recipient_address, wide: true },
            ]}
          />
        </Section>
        <Section title="Courrier">
          <DetailGrid
            items={[
              { label: "Date", value: formatDate(letter.letter_date) },
              { label: "Lieu", value: letter.place },
              {
                label: "Signataire",
                value: [letter.signatory_name, letter.signatory_title]
                  .filter(Boolean)
                  .join(", "),
              },
              {
                label: "Dernière modification",
                value: formatDateTime(letter.updated_at),
              },
            ]}
          />
        </Section>
      </div>

      <Section title="Aperçu du PDF" flush>
        <iframe
          title={`Aperçu du courrier ${letter.reference}`}
          src={`/courriers/${letter.id}/pdf?apercu=1&v=${encodeURIComponent(letter.updated_at)}`}
          className="h-[80vh] min-h-[480px] w-full rounded-b-lg bg-muted"
        />
      </Section>

      <Section title="Texte du courrier">
        <div className="flex max-w-3xl flex-col gap-3 text-sm">
          <p className="font-medium">Objet : {letter.subject}</p>
          {letter.salutation && <p>{letter.salutation}</p>}
          <FormattedText text={letter.body} />
          {letter.closing && <FormattedText text={letter.closing} />}
        </div>
      </Section>
    </div>
  )
}
