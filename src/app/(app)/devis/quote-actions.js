"use client"

import { useRouter } from "@/components/layout/navigation-progress"
import { Copy, Trash2 } from "lucide-react"

import { ConfirmAction } from "@/components/shared/confirm-action"
import { Button } from "@/components/ui/button"
import { QUOTE_TRANSITIONS } from "@/config/labels"
import { deleteQuote, duplicateQuote, setQuoteStatus } from "./actions"

const STATUS_ACTIONS = {
  envoye: {
    label: "Marquer comme envoyé",
    description:
      "Le devis ne pourra plus être modifié, sauf s'il est remis en brouillon.",
  },
  accepte: { label: "Marquer comme accepté" },
  refuse: { label: "Marquer comme refusé", destructive: true },
  expire: { label: "Marquer comme expiré" },
  brouillon: {
    label: "Remettre en brouillon",
    description: "Le devis redevient modifiable.",
  },
}

/** Changements de statut, duplication et suppression d'un devis. */
export function QuoteActions({ quote }) {
  const router = useRouter()
  const transitions = QUOTE_TRANSITIONS[quote.status] ?? []

  return (
    <div className="flex flex-wrap gap-2">
      {transitions.map((to) => {
        const config = STATUS_ACTIONS[to]
        return (
          <ConfirmAction
            key={to}
            title={`${config.label} ?`}
            description={config.description}
            confirmLabel={config.label}
            destructive={config.destructive}
            action={setQuoteStatus.bind(null, quote.id, quote.status, to)}
            trigger={
              <Button variant={to === "envoye" ? "default" : "outline"}>
                {config.label}
              </Button>
            }
          />
        )
      })}
      <ConfirmAction
        title="Dupliquer ce devis ?"
        description="Une copie modifiable est créée en brouillon, datée d'aujourd'hui et valable 30 jours."
        confirmLabel="Dupliquer"
        action={duplicateQuote.bind(null, quote.id)}
        onDone={(result) => router.push(`/devis/${result.id}`)}
        trigger={
          <Button variant="outline">
            <Copy />
            Dupliquer
          </Button>
        }
      />
      {quote.status === "brouillon" && (
        <ConfirmAction
          title="Supprimer ce devis ?"
          description="Le brouillon et ses lignes seront supprimés définitivement."
          confirmLabel="Supprimer"
          destructive
          action={deleteQuote.bind(null, quote.id)}
          onDone={() => router.push("/devis")}
          trigger={
            <Button variant="outline">
              <Trash2 />
              Supprimer
            </Button>
          }
        />
      )}
    </div>
  )
}
