import { z } from "zod"

import { createUserSchema } from "./users"

/** Compte mobile d'un client : mêmes règles d'email et de mot de passe. */
export const createClientAccountSchema = createUserSchema.pick({
  email: true,
  password: true,
})

export const resetClientPasswordSchema = z.object({
  password: createUserSchema.shape.password,
})
