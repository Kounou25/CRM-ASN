import Link from "next/link"
import { PenSquare, Settings2 } from "lucide-react"

import {
  ListToolbar,
  ListTransitionProvider,
} from "@/components/shared/list-toolbar"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import { requireModule } from "@/lib/auth"
import { formatDate } from "@/lib/format"
import { getMailConfig } from "@/lib/mail/config"
import { listMailbox, MailError } from "@/lib/mail/imap"
import { MailErrorAlert, MailNotConfigured } from "./mail-status"
import { FolderNav, MessageList, MessageListBody } from "./mailbox-view"

export const metadata = { title: "Messagerie" }

export default async function MailsPage({ searchParams }) {
  await requireModule("/mails")
  const params = await searchParams
  const config = await getMailConfig()

  const header = (
    <PageHeader
      title="Messagerie"
      description={
        config.configured
          ? `Boîte de l'entreprise : ${config.address}`
          : undefined
      }
      actions={
        <>
          <Button variant="outline" asChild>
            <Link href="/mails/configuration">
              <Settings2 />
              Configuration
            </Link>
          </Button>
          {config.configured && (
            <Button asChild>
              <Link href="/mails/nouveau">
                <PenSquare />
                Nouveau message
              </Link>
            </Button>
          )}
        </>
      }
    />
  )
  if (!config.configured)
    return (
      <div className="flex flex-col gap-4">
        {header}
        <MailNotConfigured reason={config.reason} />
      </div>
    )

  const q = (params.q ?? "").trim().slice(0, 100)
  let box
  try {
    box = await listMailbox({ folder: params.dossier ?? "INBOX", q })
  } catch (error) {
    if (!(error instanceof MailError)) console.error(error)
    return (
      <div className="flex flex-col gap-4">
        {header}
        <MailErrorAlert
          message={
            error instanceof MailError
              ? error.message
              : "La boîte mail n'a pas pu être lue."
          }
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {header}
      <ListTransitionProvider>
        <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
          <FolderNav
            folders={box.folders}
            activePath={box.folder?.path}
            unread={box.unread}
          />

          <section className="min-w-0 rounded-lg border bg-card">
            <div className="border-b p-3">
              <ListToolbar searchPlaceholder="Rechercher par objet, expéditeur ou destinataire" />
            </div>
            <MessageListBody>
              <MessageList
                key={`${box.folder.path}|${q}`}
                folder={box.folder.path}
                q={q}
                sentFolder={box.folder.specialUse === "\\Sent"}
                initialMessages={box.messages}
                initialHasMore={box.hasMore}
                total={box.total}
                today={formatDate(new Date().toISOString())}
              />
            </MessageListBody>
          </section>
        </div>
      </ListTransitionProvider>
    </div>
  )
}
