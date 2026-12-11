import Link from "next/link"
import { CircleAlert, Settings2 } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

/** Boîte non configurée : lien vers la page de configuration. */
export function MailNotConfigured({ reason }) {
  return (
    <Alert>
      <Settings2 />
      <AlertTitle>Messagerie non configurée</AlertTitle>
      <AlertDescription>
        <p>{reason}</p>
        <Button asChild size="sm" className="mt-2 w-fit">
          <Link href="/mails/configuration">Configurer la messagerie</Link>
        </Button>
      </AlertDescription>
    </Alert>
  )
}

export function MailErrorAlert({ message }) {
  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertTitle>Messagerie indisponible</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  )
}

/** « Nom <adresse> » lisible. */
export function formatAddress(entry) {
  if (!entry) return ""
  return entry.name ? `${entry.name} <${entry.address}>` : entry.address
}

export function senderName(list) {
  const first = list?.[0]
  return first ? first.name || first.address : "(inconnu)"
}
