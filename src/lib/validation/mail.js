import { z } from "zod"

import { requiredText } from "./common"

const EMAIL = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/

/** « a@x.ne, b@y.ne ; c@z.ne » -> liste d'adresses valides, ou erreur. */
const addressList = (label, { required }) =>
  z
    .preprocess((value) => value ?? "", z.string())
    .transform((value, ctx) => {
      const list = (value ?? "")
        .split(/[,;\n]/)
        .map((a) => a.trim())
        .filter(Boolean)
      if (required && list.length === 0) {
        ctx.addIssue({
          code: "custom",
          message: `${label} : champ obligatoire.`,
        })
        return z.NEVER
      }
      const invalid = list.find((a) => !EMAIL.test(a))
      if (invalid) {
        ctx.addIssue({
          code: "custom",
          message: `Adresse invalide : ${invalid}`,
        })
        return z.NEVER
      }
      if (list.length > 50) {
        ctx.addIssue({ code: "custom", message: "50 destinataires maximum." })
        return z.NEVER
      }
      return list
    })

const idList = z.preprocess((value) => {
  try {
    return typeof value === "string" ? JSON.parse(value || "[]") : value
  } catch {
    return []
  }
}, z.array(z.uuid()).max(10, "10 documents maximum.").default([]))

export const mailSchema = z.object({
  to: addressList("Destinataire", { required: true }),
  cc: addressList("Copie", { required: false }),
  subject: requiredText("Objet", 300),
  text: requiredText("Message", 50000),
  letters: idList,
  quotes: idList,
  in_reply_to: z.string().max(1000).optional().default(""),
  references: z.string().max(5000).optional().default(""),
})

/** Pièces jointes envoyées depuis l'ordinateur : 10 Mo au total. */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024

const checkbox = z.preprocess(
  (value) => value === "on" || value === true || value === "true",
  z.boolean(),
)
const port = (label) =>
  z.coerce
    .number({ error: `${label} : nombre invalide.` })
    .int(`${label} : nombre entier attendu.`)
    .min(1, `${label} : port invalide.`)
    .max(65535, `${label} : port invalide.`)
const host = (label) =>
  requiredText(label, 255).regex(
    /^[A-Za-z0-9.-]+$/,
    `${label} : nom de serveur invalide (ex. mail.exemple.com).`,
  )
const optionalEmail = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z.string().trim().regex(EMAIL, "Adresse invalide.").max(255).nullable(),
)

/** Paramètres de la boîte mail saisis par l'administrateur. */
export const mailSettingsSchema = z.object({
  imap_host: host("Serveur IMAP"),
  imap_port: port("Port IMAP"),
  imap_secure: checkbox,
  smtp_host: host("Serveur SMTP"),
  smtp_port: port("Port SMTP"),
  smtp_secure: checkbox,
  username: requiredText("Identifiant", 255),
  // Vide : on garde le mot de passe déjà enregistré.
  password: z
    .string()
    .max(500, "500 caractères maximum.")
    .optional()
    .default(""),
  from_name: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    z.string().trim().max(200, "200 caractères maximum.").nullable(),
  ),
  from_address: optionalEmail,
  save_sent: checkbox,
})
