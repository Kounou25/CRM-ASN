import { BackLink } from "@/components/shared/back-link"
import { PageHeader } from "@/components/shared/page-header"
import { requireModule } from "@/lib/auth"
import { letterOptions } from "@/lib/data/letters"
import { quoteOptions } from "@/lib/data/quotes"
import { formatDateTime } from "@/lib/format"
import { getMailConfig } from "@/lib/mail/config"
import { getMessage, MailError } from "@/lib/mail/imap"
import { MailForm } from "../mail-form"
import {
  formatAddress,
  MailErrorAlert,
  MailNotConfigured,
} from "../mail-status"

export const metadata = { title: "Nouveau message" }

const isUuid = (v) =>
  typeof v === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)

/** Pré-remplissage d'une réponse : destinataire, objet, citation, fil. */
function replyDefaults(message, own, all) {
  const sender = message.replyTo.length ? message.replyTo : message.from
  const ownAddress = own.toLowerCase()
  const notOwn = (a) => a.address && a.address.toLowerCase() !== ownAddress
  const to = sender.filter(notOwn)
  const toSet = new Set(to.map((a) => a.address.toLowerCase()))
  const cc = all
    ? [...message.to, ...message.cc].filter(
        (a) => notOwn(a) && !toSet.has(a.address.toLowerCase()),
      )
    : []
  const quoted = (message.text || "")
    .trim()
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n")
  return {
    to: to.map((a) => a.address).join(", "),
    cc: cc.map((a) => a.address).join(", "),
    subject: /^re\s*:/i.test(message.subject)
      ? message.subject
      : `Re : ${message.subject}`,
    text: `\n\n\nLe ${formatDateTime(message.date)}, ${message.from.map(formatAddress).join(", ")} a écrit :\n${quoted}`,
    in_reply_to: message.messageId ?? "",
    references: [...message.references, message.messageId]
      .filter(Boolean)
      .join(" "),
  }
}

export default async function NewMailPage({ searchParams }) {
  await requireModule("/mails")
  const params = await searchParams
  const config = await getMailConfig()
  const back = <BackLink href="/mails">Messagerie</BackLink>
  if (!config.configured)
    return (
      <div className="flex flex-col gap-4">
        {back}
        <MailNotConfigured reason={config.reason} />
      </div>
    )

  let defaults = {}
  const replyUid = Number.parseInt(params.reponse ?? "", 10)
  if (replyUid > 0) {
    try {
      const original = await getMessage(params.dossier || "INBOX", replyUid, {
        markSeen: false,
        inlineImages: false,
      })
      if (original)
        defaults = replyDefaults(original, config.address, params.tous === "1")
    } catch (error) {
      if (!(error instanceof MailError)) console.error(error)
      return (
        <div className="flex flex-col gap-4">
          {back}
          <MailErrorAlert
            message={
              error instanceof MailError
                ? error.message
                : "Le message d'origine n'a pas pu être lu."
            }
          />
        </div>
      )
    }
  }

  const [letters, quotes] = await Promise.all([letterOptions(), quoteOptions()])
  if (
    isUuid(params.courrier) &&
    letters.some((l) => l.value === params.courrier)
  )
    defaults.letters = [params.courrier]
  if (isUuid(params.devis) && quotes.some((q) => q.value === params.devis))
    defaults.quotes = [params.devis]

  return (
    <div className="flex flex-col gap-4">
      {back}
      <PageHeader title={replyUid > 0 ? "Répondre" : "Nouveau message"} />
      <MailForm
        defaults={defaults}
        letters={letters}
        quotes={quotes}
        from={`${config.fromName} <${config.address}>`}
      />
    </div>
  )
}
