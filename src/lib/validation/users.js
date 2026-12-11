import { z } from "zod"

import { ROLES } from "@/config/permissions"
import { optionalUuid, requiredEnum, requiredText } from "./common"

const password = z
  .string({ error: "Mot de passe : champ obligatoire." })
  .min(8, "Le mot de passe doit contenir au moins 8 caractères.")
  .max(72, "72 caractères maximum.")

const base = {
  full_name: requiredText("Nom complet", 200),
  role: requiredEnum(ROLES, "Sélectionnez un rôle."),
  employee_id: optionalUuid,
}

export const createUserSchema = z.object({
  ...base,
  email: z
    .string({ error: "Email : champ obligatoire." })
    .trim()
    .toLowerCase()
    .pipe(z.email("Adresse email invalide.")),
  password,
})

export const updateUserSchema = z.object({
  ...base,
  // Vide = mot de passe inchangé.
  password: z.preprocess(
    (value) => (typeof value === "string" && value === "" ? null : value),
    password.nullable(),
  ),
})
