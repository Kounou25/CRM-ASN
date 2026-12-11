import { z } from "zod"

import {
  optionalEmail,
  optionalPhone,
  optionalText,
  optionalUuid,
  requiredDate,
  requiredText,
} from "./common"

const number = (label, { min, max, integer }) => {
  let schema = z.coerce.number({ error: `${label} : nombre invalide.` })
  if (integer) schema = schema.int(`${label} : nombre entier attendu.`)
  return schema
    .min(min, `${label} : ${min} minimum.`)
    .max(max, `${label} : valeur trop élevée.`)
}

export const quoteLineSchema = z.object({
  description: requiredText("Désignation", 500),
  quantity: number("Quantité", { min: 0.01, max: 1000000 }),
  unit: z.string().trim().max(40, "Unité : 40 caractères maximum."),
  unit_price: number("Prix unitaire", {
    min: 0,
    max: 100000000000,
    integer: true,
  }),
})

export const quoteSchema = z
  .object({
    client_id: optionalUuid,
    client_name: requiredText("Nom du client", 200),
    client_contact: optionalText(200),
    client_phone: optionalPhone,
    client_email: optionalEmail,
    client_address: optionalText(500),
    title: requiredText("Objet du devis", 200),
    intro: optionalText(),
    issue_date: requiredDate("Date du devis"),
    valid_until: requiredDate("Valable jusqu'au"),
    vat_enabled: z.preprocess(
      (value) => value === "on" || value === true,
      z.boolean(),
    ),
    vat_rate: number("Taux de TVA", { min: 0, max: 100 }),
    notes: optionalText(),
    terms: optionalText(),
    lines: z.preprocess(
      (value) => {
        try {
          return typeof value === "string" ? JSON.parse(value || "[]") : value
        } catch {
          return []
        }
      },
      z.array(quoteLineSchema).min(1, "Ajoutez au moins une ligne au devis."),
    ),
  })
  .refine((q) => q.valid_until >= q.issue_date, {
    path: ["valid_until"],
    message: "La date de validité doit suivre la date du devis.",
  })

/** Total d'une ligne, arrondi comme dans la base. */
export function lineTotal(line) {
  const value = Number(line.quantity) * Number(line.unit_price)
  return Number.isFinite(value) ? Math.round(value) : 0
}
