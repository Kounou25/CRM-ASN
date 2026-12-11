import { z } from "zod"

import {
  optionalDate,
  optionalText,
  optionalUuid,
  requiredDate,
  requiredTime,
  requiredUuid,
  uuidList,
} from "./common"

const base = {
  site_id: requiredUuid("le site"),
  team_id: optionalUuid,
  start_date: requiredDate("Date de début"),
  end_date: optionalDate,
  start_time: requiredTime("Heure de début"),
  end_time: requiredTime("Heure de fin"),
  notes: optionalText(),
}

const endAfterStart = (v) => !v.end_date || v.end_date >= v.start_date
const endMessage = {
  path: ["end_date"],
  message: "La date de fin doit être postérieure ou égale à la date de début.",
}

export const assignmentCreateSchema = z
  .object({
    ...base,
    employee_ids: uuidList("Sélectionnez au moins un agent."),
  })
  .refine(endAfterStart, endMessage)

export const assignmentUpdateSchema = z
  .object({ ...base, employee_id: requiredUuid("l'agent") })
  .refine(endAfterStart, endMessage)

export const assignmentCloseSchema = z.object({
  end_date: requiredDate("Date de fin"),
})
