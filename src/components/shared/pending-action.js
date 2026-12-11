"use client"

import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

export const PENDING_MESSAGE =
  "Disponible une fois la base de données connectée."

/**
 * Action affichée mais pas encore branchée sur Supabase.
 * Elle reste désactivée pour ne jamais simuler une fonctionnalité.
 */
export function PendingAction({
  icon,
  children,
  variant = "default",
  ...props
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {/* Le span permet d'afficher l'infobulle sur un bouton désactivé. */}
        <span tabIndex={0} className="inline-flex rounded-md">
          <Button variant={variant} disabled {...props}>
            {icon}
            {children}
          </Button>
        </span>
      </TooltipTrigger>
      <TooltipContent>{PENDING_MESSAGE}</TooltipContent>
    </Tooltip>
  )
}
