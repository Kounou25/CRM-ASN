"use client"

import { useRouter } from "@/components/layout/navigation-progress"
import { Copy, Trash2 } from "lucide-react"

import { ConfirmAction } from "@/components/shared/confirm-action"
import { Button } from "@/components/ui/button"
import { deleteLetter, duplicateLetter } from "./actions"

/** Duplication et suppression d'un courrier. */
export function LetterActions({ letterId }) {
  const router = useRouter()
  return (
    <>
      <ConfirmAction
        title="Dupliquer ce courrier ?"
        description="Une copie est créée avec une nouvelle référence, datée d'aujourd'hui."
        confirmLabel="Dupliquer"
        action={duplicateLetter.bind(null, letterId)}
        onDone={(result) => router.push(`/courriers/${result.id}`)}
        trigger={
          <Button variant="outline">
            <Copy />
            Dupliquer
          </Button>
        }
      />
      <ConfirmAction
        title="Supprimer ce courrier ?"
        description="Le courrier sera supprimé définitivement."
        confirmLabel="Supprimer"
        destructive
        action={deleteLetter.bind(null, letterId)}
        onDone={() => router.push("/courriers")}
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
