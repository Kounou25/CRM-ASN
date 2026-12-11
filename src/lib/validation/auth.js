import { z } from "zod"

/** Partagé par le formulaire (client) et la Server Action (serveur). */
export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Saisissez votre adresse email.")
    .pipe(z.email("Adresse email invalide.")),
  password: z.string().min(1, "Saisissez votre mot de passe."),
})

export { fieldErrors } from "./common"
