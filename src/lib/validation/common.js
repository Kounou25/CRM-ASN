import { z } from "zod"

/** Briques de validation partagées par le client et le serveur. */

const blankToNull = (value) =>
  value === undefined ||
  value === null ||
  (typeof value === "string" && (value.trim() === "" || value === "none"))
    ? null
    : value

const DATE = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^\d{2}:\d{2}(:\d{2})?$/
const PHONE = /^[+0-9 ().-]{6,20}$/

export const requiredText = (label, max = 200) =>
  z
    .string({ error: `${label} : champ obligatoire.` })
    .trim()
    .min(1, `${label} : champ obligatoire.`)
    .max(max, `${label} : ${max} caractères maximum.`)

export const optionalText = (max = 2000) =>
  z.preprocess(
    blankToNull,
    z.string().trim().max(max, `${max} caractères maximum.`).nullable(),
  )

export const optionalEmail = z.preprocess(
  blankToNull,
  z.email("Adresse email invalide.").nullable(),
)

export const optionalPhone = z.preprocess(
  blankToNull,
  z.string().trim().regex(PHONE, "Numéro de téléphone invalide.").nullable(),
)

export const requiredDate = (label) =>
  z
    .string({ error: `${label} : champ obligatoire.` })
    .regex(DATE, `${label} : champ obligatoire.`)

export const optionalDate = z.preprocess(
  blankToNull,
  z.string().regex(DATE, "Date invalide.").nullable(),
)

export const requiredTime = (label) =>
  z
    .string({ error: `${label} : champ obligatoire.` })
    .regex(TIME, `${label} : heure invalide.`)

export const optionalTime = z.preprocess(
  blankToNull,
  z.string().regex(TIME, "Heure invalide.").nullable(),
)

export const requiredUuid = (label) =>
  z.uuid({ error: `Sélectionnez ${label}.` })

export const optionalUuid = z.preprocess(blankToNull, z.uuid().nullable())

export const requiredEnum = (labels, message) =>
  z.enum(Object.keys(labels), { error: message })

/** Liste d'identifiants transmise en JSON dans un champ caché. */
export const uuidList = (message) =>
  z.preprocess(
    (value) => {
      try {
        return typeof value === "string" ? JSON.parse(value || "[]") : value
      } catch {
        return []
      }
    },
    z.array(z.uuid()).min(1, message),
  )

/** Date et heure saisies au Niger (AAAA-MM-JJTHH:MM) → ISO avec fuseau +01:00. */
export const localDateTime = (label) =>
  z
    .string({ error: `${label} : champ obligatoire.` })
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, `${label} : champ obligatoire.`)
    .transform((value) => `${value}:00+01:00`)

/** Transforme une erreur Zod en { champ: message }. */
export function fieldErrors(error) {
  const errors = {}
  for (const issue of error.issues) {
    const key = issue.path[0]
    if (key && !errors[key]) errors[key] = issue.message
  }
  return errors
}

/** FormData → objet simple (les fichiers sont ignorés). */
export function formValues(formData) {
  const values = {}
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") values[key] = value
  }
  return values
}
