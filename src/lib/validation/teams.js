import { z } from "zod"

import {
  optionalText,
  optionalUuid,
  requiredText,
  requiredUuid,
} from "./common"

export const teamSchema = z.object({
  name: requiredText("Nom de l'équipe", 100),
  description: optionalText(),
  leader_id: optionalUuid,
})

export const memberSchema = z.object({
  employee_id: requiredUuid("un employé"),
})
