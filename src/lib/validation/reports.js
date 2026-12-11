import { z } from "zod"

import { PRESENCE } from "@/config/labels"
import { localDateTime, optionalText, requiredUuid } from "./common"

const agent = z.object({
  employee_id: z.uuid(),
  assignment_id: z.uuid().nullable().optional(),
  presence: z.enum(Object.keys(PRESENCE), {
    error: "Indiquez la présence de chaque agent.",
  }),
  remark: z.string().trim().max(500).nullable().optional(),
})

export const reportSchema = z.object({
  site_id: requiredUuid("le site contrôlé"),
  controller_id: requiredUuid("le contrôleur"),
  controlled_at: localDateTime("Date et heure du contrôle"),
  notes: optionalText(),
  agents: z.preprocess(
    (value) => {
      try {
        return typeof value === "string" ? JSON.parse(value || "[]") : value
      } catch {
        return []
      }
    },
    z.array(agent).min(1, "Ajoutez au moins un agent attendu."),
  ),
})
