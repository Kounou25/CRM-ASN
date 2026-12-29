"use server"

import { revalidatePath } from "next/cache"

import { actionError, parseForm, success } from "@/lib/actions"
import { requireRole } from "@/lib/auth"
import { createAdminClient } from "@/lib/supabase/admin"
import {
  createClientAccountSchema,
  resetClientPasswordSchema,
} from "@/lib/validation/client-accounts"

/** Crée le compte avec lequel le client se connecte à l'application mobile. */
export async function createClientAccount(clientId, formData) {
  await requireRole("admin")
  const { data, error: invalid } = parseForm(
    createClientAccountSchema,
    formData,
  )
  if (invalid) return invalid

  const admin = createAdminClient()
  const { data: created, error } = await admin.auth.admin.createUser({
    email: data.email,
    password: data.password,
    email_confirm: true,
  })
  if (error) return accountError(error, "Le compte n'a pas pu être créé.")

  const { error: linkError } = await admin.from("client_accounts").insert({
    user_id: created.user.id,
    client_id: clientId,
    email: data.email,
  })
  if (linkError) {
    // Pas de compte de connexion sans client : on annule la création.
    await admin.auth.admin.deleteUser(created.user.id)
    if (linkError.code === "23505")
      return { ok: false, message: "Ce client a déjà un compte mobile." }
    return actionError(linkError, "Le compte n'a pas pu être créé.")
  }
  revalidatePath(`/clients/${clientId}`)
  return success("Compte créé. Transmettez le mot de passe au client.")
}

export async function resetClientPassword(clientId, formData) {
  await requireRole("admin")
  const { data, error: invalid } = parseForm(
    resetClientPasswordSchema,
    formData,
  )
  if (invalid) return invalid

  const admin = createAdminClient()
  const { data: account } = await admin
    .from("client_accounts")
    .select("user_id")
    .eq("client_id", clientId)
    .maybeSingle()
  if (!account) return { ok: false, message: "Compte introuvable." }
  const { error } = await admin.auth.admin.updateUserById(account.user_id, {
    password: data.password,
  })
  if (error)
    return accountError(error, "Le mot de passe n'a pas pu être changé.")
  return success("Mot de passe changé. Transmettez-le au client.")
}

/** Un compte désactivé est refusé à chaque appel de l'API, même déjà connecté. */
export async function setClientAccountActive(clientId, active) {
  await requireRole("admin")
  const { data, error } = await createAdminClient()
    .from("client_accounts")
    .update({ is_active: active })
    .eq("client_id", clientId)
    .select("user_id")
  if (error) return actionError(error, "Le compte n'a pas pu être modifié.")
  if (!data.length) return { ok: false, message: "Compte introuvable." }
  revalidatePath(`/clients/${clientId}`)
  return success(active ? "Compte réactivé." : "Compte désactivé.")
}

function accountError(error, fallback) {
  if (error.code === "email_exists")
    return {
      ok: false,
      message: "Un compte existe déjà avec cette adresse email.",
      errors: { email: "Adresse déjà utilisée." },
    }
  if (error.code === "weak_password")
    return {
      ok: false,
      message: "Mot de passe refusé : choisissez-en un plus robuste.",
      errors: { password: "Mot de passe trop faible." },
    }
  console.error(error)
  return { ok: false, message: fallback }
}
