import "server-only"

import { cache } from "react"
import { redirect } from "next/navigation"
import { connection } from "next/server"

import { createClient } from "@/lib/supabase/server"
import { moduleAccess } from "@/config/permissions"

/**
 * Utilisateur connecté et son profil, ou null.
 * Mis en cache pour la durée d'une requête.
 */
const getSession = cache(async () => {
  // La session dépend de la requête (cookies, heure d'expiration du jeton) :
  // on exclut ce rendu du prérendu statique.
  await connection()
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub
  if (!userId) return { signedIn: false, profile: null }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, is_active, employee_id")
    .eq("id", userId)
    .maybeSingle()

  return { signedIn: true, profile: profile?.is_active ? profile : null }
})

export async function getCurrentUser() {
  const { profile } = await getSession()
  return profile
}

/** Exige un utilisateur connecté dont le compte est actif. */
export async function requireUser() {
  const { signedIn, profile } = await getSession()
  if (!signedIn) redirect("/connexion")
  // Session valide mais compte désactivé ou sans profil : on déconnecte.
  if (!profile) redirect("/deconnexion?raison=compte-inactif")
  return profile
}

/** Exige l'un des rôles donnés ; sinon page « Accès refusé ». */
export async function requireRole(...roles) {
  const user = await requireUser()
  if (!roles.includes(user.role)) redirect("/acces-refuse")
  return user
}

/** Exige l'accès au module identifié par son chemin (voir config/permissions). */
export async function requireModule(href) {
  return requireRole(...(moduleAccess[href] ?? []))
}
