import { z } from "zod"

import {
  INCIDENT_CATEGORIES,
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
} from "@/config/labels"
import {
  localDateTime,
  optionalText,
  optionalUuid,
  requiredEnum,
  requiredText,
  requiredUuid,
} from "./common"

export const incidentSchema = z.object({
  title: requiredText("Titre", 200),
  description: optionalText(),
  category: requiredEnum(INCIDENT_CATEGORIES, "Sélectionnez la catégorie."),
  severity: requiredEnum(INCIDENT_SEVERITIES, "Sélectionnez la gravité."),
  site_id: requiredUuid("le site concerné"),
  occurred_at: localDateTime("Date et heure"),
  reporter_employee_id: optionalUuid,
  reporter_name: optionalText(200),
  notes: optionalText(),
})

export const statusChangeSchema = z.object({
  status: requiredEnum(INCIDENT_STATUSES, "Sélectionnez le nouveau statut."),
  comment: optionalText(1000),
})
