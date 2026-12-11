"use client"

import { useRouter } from "@/components/layout/navigation-progress"
import { MailOpen, Trash2 } from "lucide-react"

import { ConfirmAction } from "@/components/shared/confirm-action"
import { Button } from "@/components/ui/button"
import { deleteMessage, markUnread } from "../actions"

/** Marquer comme non lu et supprimer un message. */
export function MessageActions({ folder, uid }) {
  const router = useRouter()
  const back = `/mails?dossier=${encodeURIComponent(folder)}`
  return (
    <>
      <ConfirmAction
        title="Marquer comme non lu ?"
        description="Le message apparaîtra de nouveau comme non lu dans la liste."
        confirmLabel="Marquer comme non lu"
        action={markUnread.bind(null, folder, uid)}
        onDone={() => router.push(back)}
        trigger={
          <Button variant="outline">
            <MailOpen />
            Non lu
          </Button>
        }
      />
      <ConfirmAction
        title="Supprimer ce message ?"
        description="Le message est déplacé dans la corbeille. Depuis la corbeille, il est supprimé définitivement."
        confirmLabel="Supprimer"
        destructive
        action={deleteMessage.bind(null, folder, uid)}
        onDone={() => router.push(back)}
        trigger={
          <Button variant="outline">
            <Trash2 />
            Supprimer
          </Button>
        }
      />
    </>
  )
}
