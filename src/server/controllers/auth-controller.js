import "server-only"

import { createClient as createCookieClient } from "@/lib/supabase/server"
import { signInSchema } from "@/lib/validation/auth"
import {
  authenticate,
  bearerToken,
  createStatelessClient,
  loadActiveProfile,
} from "@/server/auth"
import { ApiError, json, noContent, readBody, validate } from "@/server/http"

/** Partie publique d'une session Supabase renvoyée au client. */
export function sessionPayload(session) {
  return {
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    token_type: session.token_type,
    expires_in: session.expires_in,
    expires_at: session.expires_at,
  }
}

/** Échec de connexion Supabase → ApiError. */
export function signInError(error) {
  if (error.code === "user_banned")
    return new ApiError(
      403,
      "Ce compte est désactivé. Contactez un administrateur.",
    )
  if (error.status === 429)
    return new ApiError(429, "Trop de tentatives. Réessayez plus tard.")
  return new ApiError(401, "Email ou mot de passe incorrect.")
}

/** Jeton de renouvellement du corps de la requête, ou ApiError 422. */
export async function readRefreshToken(request) {
  const { values } = await readBody(request)
  const refreshToken = values.refresh_token
  if (typeof refreshToken !== "string" || !refreshToken)
    throw new ApiError(422, "Vérifiez les champs signalés.", {
      refresh_token: "Jeton de renouvellement manquant.",
    })
  return refreshToken
}

/**
 * POST /api/auth/login — { email, password }
 * Ouvre la session : renvoie les jetons (application mobile, client externe)
 * et pose aussi le cookie de session (navigateur sur le même domaine).
 */
export async function login(request) {
  const { values } = await readBody(request)
  const credentials = validate(signInSchema, values)

  const supabase = await createCookieClient()
  const { data, error } = await supabase.auth.signInWithPassword(credentials)
  if (error) throw signInError(error)

  let user
  try {
    user = await loadActiveProfile(supabase, data.user.id)
  } catch (inactive) {
    await supabase.auth.signOut()
    throw inactive
  }
  return json({ user, session: sessionPayload(data.session) })
}

/**
 * POST /api/auth/refresh — { refresh_token }
 * Renouvelle un jeton d'accès expiré (clients par jeton uniquement).
 */
export async function refresh(request) {
  const refreshToken = await readRefreshToken(request)
  const supabase = createStatelessClient()
  const { data, error } = await supabase.auth.refreshSession({
    refresh_token: refreshToken,
  })
  if (error || !data.session)
    throw new ApiError(401, "Session expirée. Reconnectez-vous.")

  const user = await loadActiveProfile(
    createStatelessClient(data.session.access_token),
    data.session.user.id,
  )
  return json({ user, session: sessionPayload(data.session) })
}

/**
 * POST /api/auth/logout
 * Ferme la session courante (jeton Bearer ou cookie). Toujours 204 :
 * une session déjà expirée est considérée comme fermée.
 */
export async function logout(request) {
  const token = bearerToken(request)
  if (token) {
    // Révoque la session liée à ce jeton (scope « local » : cet appareil seulement).
    await createStatelessClient(token).auth.admin.signOut(token, "local")
  } else {
    const supabase = await createCookieClient()
    await supabase.auth.signOut()
  }
  return noContent()
}

/** GET /api/auth/me — profil de l'utilisateur connecté. */
export async function me(request) {
  const { user } = await authenticate(request)
  return json({ user })
}
