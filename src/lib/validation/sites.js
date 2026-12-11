import { z } from "zod"

import {
  optionalPhone,
  optionalText,
  optionalTime,
  requiredText,
  requiredUuid,
} from "./common"

export const siteSchema = z.object({
  client_id: requiredUuid("le client"),
  name: requiredText("Nom du site", 200),
  description: optionalText(),
  address: optionalText(500),
  city: optionalText(100),
  region: z.preprocess(
    (v) => (v === "none" || v === "" ? null : v),
    z.string().max(100).nullable(),
  ),
  contact_name: optionalText(200),
  contact_phone: optionalPhone,
  required_headcount: z.coerce
    .number({ error: "Effectif requis : nombre invalide." })
    .int("Effectif requis : nombre entier.")
    .min(1, "Effectif requis : au moins 1.")
    .max(500, "Effectif requis : 500 maximum."),
  surveillance_type: optionalText(100),
  service_start_time: optionalTime,
  service_end_time: optionalTime,
  service_days: z.preprocess(
    (value) =>
      String(value ?? "")
        .split(",")
        .filter(Boolean)
        .map(Number),
    z
      .array(z.number().int().min(1).max(7))
      .min(1, "Choisissez au moins un jour de service."),
  ),
})
