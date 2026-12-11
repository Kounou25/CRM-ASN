import { Power, PowerOff } from "lucide-react"

import { ConfirmAction } from "@/components/shared/confirm-action"
import { Button } from "@/components/ui/button"

/**
 * Bouton Activer / Désactiver d'une fiche (clients, sites, équipes).
 * `activate` et `deactivate` sont des Server Actions déjà liées à l'identifiant.
 */
export function StatusToggle({
  status,
  activate,
  deactivate,
  noun,
  deactivateHint,
}) {
  if (status === "actif") {
    return (
      <ConfirmAction
        title={`Désactiver ${noun} ?`}
        description={deactivateHint}
        confirmLabel="Désactiver"
        action={deactivate}
        trigger={
          <Button variant="outline">
            <PowerOff />
            Désactiver
          </Button>
        }
      />
    )
  }
  return (
    <ConfirmAction
      title={`Réactiver ${noun} ?`}
      confirmLabel="Réactiver"
      action={activate}
      trigger={
        <Button variant="outline">
          <Power />
          Réactiver
        </Button>
      }
    />
  )
}

/** Éléments de menu Activer / Désactiver pour RowActions. */
export function statusMenuItems({
  status,
  activate,
  deactivate,
  noun,
  deactivateHint,
}) {
  return status === "actif"
    ? [
        {
          label: "Désactiver",
          icon: <PowerOff />,
          action: deactivate,
          confirm: {
            title: `Désactiver ${noun} ?`,
            description: deactivateHint,
          },
        },
      ]
    : [
        {
          label: "Réactiver",
          icon: <Power />,
          action: activate,
          confirm: { title: `Réactiver ${noun} ?` },
        },
      ]
}
