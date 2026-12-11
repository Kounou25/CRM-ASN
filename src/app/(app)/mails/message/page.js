import Link from "next/link"
import { notFound } from "next/navigation"
import { Paperclip, Reply, ReplyAll } from "lucide-react"

import { BackLink } from "@/components/shared/back-link"
import { Button } from "@/components/ui/button"
import { requireModule } from "@/lib/auth"
import { formatDateTime } from "@/lib/format"
import { getMailConfig } from "@/lib/mail/config"
import { getMessage, MailError } from "@/lib/mail/imap"
import {
  formatAddress,
  MailErrorAlert,
  MailNotConfigured,
} from "../mail-status"
import { MessageActions } from "./message-actions"

export const metadata = { title: "Message" }

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} o`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`
  return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} Mo`
}

/**
 * HTML du message affiché dans un cadre isolé : aucun script, aucun accès à
 * l'application ; seules les images et les styles du message sont chargés.
 */
function sandboxedHtml(html) {
  return `<!doctype html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: https:; style-src 'unsafe-inline'; font-src data: https:">
<base target="_blank">
<style>body{margin:0;padding:16px;font-family:system-ui,sans-serif;font-size:14px;line-height:1.5;color:#0f172a;background:#fff;word-wrap:break-word}img{max-width:100%;height:auto}</style>
</head><body>${html}</body></html>`
}

export default async function MessagePage({ searchParams }) {
  await requireModule("/mails")
  const { dossier, uid: rawUid } = await searchParams
  const folder = dossier || "INBOX"
  const uid = Number.parseInt(rawUid ?? "", 10)
  if (!Number.isInteger(uid) || uid <= 0) notFound()

  const back = (
    <BackLink href={`/mails?dossier=${encodeURIComponent(folder)}`}>
      Messagerie
    </BackLink>
  )
  const config = await getMailConfig()
  if (!config.configured)
    return (
      <div className="flex flex-col gap-4">
        {back}
        <MailNotConfigured reason={config.reason} />
      </div>
    )

  let message
  try {
    message = await getMessage(folder, uid)
  } catch (error) {
    if (!(error instanceof MailError)) console.error(error)
    return (
      <div className="flex flex-col gap-4">
        {back}
        <MailErrorAlert
          message={
            error instanceof MailError
              ? error.message
              : "Le message n'a pas pu être lu."
          }
        />
      </div>
    )
  }
  if (!message) notFound()

  const replyBase = `/mails/nouveau?dossier=${encodeURIComponent(folder)}&reponse=${uid}`
  const others = [...message.to, ...message.cc].filter(
    (a) => a.address?.toLowerCase() !== config.address.toLowerCase(),
  )

  return (
    <div className="flex flex-col gap-4">
      {back}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <h1 className="min-w-0 text-lg font-semibold tracking-tight break-words">
          {message.subject}
        </h1>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href={replyBase}>
              <Reply />
              Répondre
            </Link>
          </Button>
          {others.length > 1 && (
            <Button variant="outline" asChild>
              <Link href={`${replyBase}&tous=1`}>
                <ReplyAll />
                Répondre à tous
              </Link>
            </Button>
          )}
          <MessageActions folder={folder} uid={uid} />
        </div>
      </div>

      <section className="rounded-lg border bg-card">
        <dl className="grid gap-x-4 gap-y-1 border-b px-4 py-3 text-sm sm:grid-cols-[max-content_minmax(0,1fr)]">
          <dt className="text-muted-foreground">De</dt>
          <dd className="font-medium break-words">
            {message.from.map(formatAddress).join(", ")}
          </dd>
          <dt className="text-muted-foreground">À</dt>
          <dd className="break-words">
            {message.to.map(formatAddress).join(", ") || "—"}
          </dd>
          {message.cc.length > 0 && (
            <>
              <dt className="text-muted-foreground">Copie</dt>
              <dd className="break-words">
                {message.cc.map(formatAddress).join(", ")}
              </dd>
            </>
          )}
          <dt className="text-muted-foreground">Date</dt>
          <dd>{formatDateTime(message.date)}</dd>
        </dl>

        {message.attachments.length > 0 && (
          <ul className="flex flex-wrap gap-2 border-b px-4 py-3">
            {message.attachments.map((att) => (
              <li key={att.part}>
                <a
                  href={`/mails/piece-jointe?dossier=${encodeURIComponent(folder)}&uid=${uid}&partie=${att.part}`}
                  className="inline-flex max-w-72 items-center gap-1.5 rounded-md border px-2.5 py-1 text-sm hover:bg-accent"
                >
                  <Paperclip className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate">{att.filename}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatSize(att.size)}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}

        {message.html ? (
          <iframe
            title="Contenu du message"
            sandbox="allow-popups allow-popups-to-escape-sandbox"
            srcDoc={sandboxedHtml(message.html)}
            className="h-[70vh] min-h-96 w-full rounded-b-lg bg-white"
          />
        ) : (
          <div className="px-4 py-4 text-sm whitespace-pre-wrap break-words">
            {message.text || "(message vide)"}
          </div>
        )}
      </section>
    </div>
  )
}
