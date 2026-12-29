import { z } from "zod"

import { ALERT_STATUSES } from "@/config/labels"
import { optionalText, requiredEnum } from "./common"

const coordinate = (label, max) =>
  z
    .number({ error: `${label} : nombre obligatoire.` })
    .min(-max, `${label} invalide.`)
    .max(max, `${label} invalide.`)

/** Alerte envoyée par l'application mobile du client (corps JSON). */
export const triggerAlertSchema = z.object({
  latitude: coordinate("Latitude", 90),
  longitude: coordinate("Longitude", 180),
  accuracy: z.number().min(0, "Précision invalide.").nullish(),
  message: optionalText(500),
})

export const alertStatusSchema = z.object({
  status: requiredEnum(ALERT_STATUSES, "Sélectionnez le nouveau statut."),
  comment: optionalText(1000),
})
