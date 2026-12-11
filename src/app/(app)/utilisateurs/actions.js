"use server"

import { revalidatePath } from "next/cache"

import { actionError, parseForm, success } from "@/lib/actions"
import { requireRole } from "@/lib/auth"
import { createAdminClient } from "@/lib/supabase/admin"
import { createUserSchema, updateUserSchema } from "@/lib/validation/users"

// Bannissement « illimité » (environ 100 ans) pour un compte désactivé.
const BAN_FOREVER = "876000h"

function authError(error, fallback) {
  const message = error?.message ?? ""
  if (/already|registered|exists/i.test(message))
    return {
      ok: false,
      message: "Un compte existe déjà avec cette adresse email.",
      errors: { email: "Adresse déjà utilisée." },
    }
  if (/password/i.test(message))
    return {
      ok: false,
      message: "Mot de passe refusé : choisissez-en un plus robuste.",
      errors: { password: "Mot de passe trop faible." },
    }
  console.error(error)
  return { ok: false, message: fallback }
}

export async function createUser(formData) {
  await requireRole("admin")
  const { data, error: invalid } = parseForm(createUserSchema, formData)
  if (invalid) return invalid

  const admin = createAdminClient()
  const { data: created, error } = await admin.auth.admin.createUser({
    email: data.email,
    password: data.password,
    email_confirm: true,
    user_metadata: { full_name: data.full_name },
  })
  if (error) return authError(error, "Le compte n'a pas pu être créé.")

  const { error: profileError } = await admin.from("profiles").insert({
    id: created.user.id,
    full_name: data.full_name,
    email: data.email,
    role: data.role,
    employee_id: data.employee_id,
  })
  if (profileError) {
    // Pas de compte de connexion sans profil : on annule la création.
    await admin.auth.admin.deleteUser(created.user.id)
    return actionError(profileError, "Le compte n'a pas pu être créé.")
  }

  revalidatePath("/utilisateurs")
  return success("Compte créé. Transmettez le mot de passe à l'utilisateur.")
}

export async function updateUser(id, formData) {
  const me = await requireRole("admin")
  const { data, error: invalid } = parseForm(updateUserSchema, formData)
  if (invalid) return invalid
  if (id === me.id && data.role !== me.role)
    return {
      ok: false,
      message: "Vous ne pouvez pas modifier votre propre rôle.",
      errors: { role: "Demandez à un autre administrateur." },
    }

  const admin = createAdminClient()
  const { error } = await admin
    .from("profiles")
    .update({
      full_name: data.full_name,
      role: data.role,
      employee_id: data.employee_id,
    })
    .eq("id", id)
  if (error) return actionError(error, "Le compte n'a pas pu être modifié.")

  const { error: authUpdateError } = await admin.auth.admin.updateUserById(id, {
    user_metadata: { full_name: data.full_name },
    ...(data.password ? { password: data.password } : {}),
  })
  if (authUpdateError)
    return authError(
      authUpdateError,
      "Profil enregistré, mais le mot de passe n'a pas pu être changé.",
    )

  revalidatePath("/utilisateurs")
  return success(
    data.password
      ? "Compte et mot de passe enregistrés."
      : "Compte enregistré.",
  )
}

export async function setUserActive(id, active) {
  const me = await requireRole("admin")
  if (id === me.id && !active)
    return {
      ok: false,
      message: "Vous ne pouvez pas désactiver votre propre compte.",
    }

  const admin = createAdminClient()
  if (active) {
    const { error: banError } = await admin.auth.admin.updateUserById(id, {
      ban_duration: "none",
    })
    if (banError)
      return authError(banError, "Le compte n'a pas pu être réactivé.")
    const { error } = await admin
      .from("profiles")
      .update({ is_active: true })
      .eq("id", id)
    if (error) return actionError(error, "Le compte n'a pas pu être réactivé.")
  } else {
    // Le profil d'abord : le trigger refuse de désactiver le dernier administrateur.
    const { error } = await admin
      .from("profiles")
      .update({ is_active: false })
      .eq("id", id)
    if (error) return actionError(error, "Le compte n'a pas pu être désactivé.")
    const { error: banError } = await admin.auth.admin.updateUserById(id, {
      ban_duration: BAN_FOREVER,
    })
    if (banError) {
      await admin.from("profiles").update({ is_active: true }).eq("id", id)
      return authError(banError, "Le compte n'a pas pu être désactivé.")
    }
  }

  revalidatePath("/utilisateurs")
  return success(active ? "Compte réactivé." : "Compte désactivé.")
}
