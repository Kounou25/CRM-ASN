import "server-only"

import { revalidatePath } from "next/cache"

import { signInSchema } from "@/lib/validation/auth"
import { triggerAlertSchema } from "@/lib/validation/alerts"
import { createStatelessClient } from "@/server/auth"
import { authenticateClient, loadClientAccount } from "@/server/client-auth"
import {
  readRefreshToken,
  sessionPayload,
  signInError,
} from "@/server/controllers/auth-controller"
import {
  ApiError,
  dbError,
  json,
  noContent,
  readBody,
  validate,
} from "@/server/http"

/**
 * API de l'application mobile des clients. Toujours par jeton Bearer :
 * aucun cookie n'est posé, pour ne jamais ouvrir de session d'administration.
 */

/** POST /api/client/auth/login — { email, password } */
export async function login(request) {
  const { values } = await readBody(request)
  const credentials = validate(signInSchema, values)
  const { data, error } =
    await createStatelessClient().auth.signInWithPassword(credentials)
  if (error) throw signInError(error)

  const token = data.session.access_token
  const supabase = createStatelessClient(token)
  try {
    const account = await loadClientAccount(supabase, data.user.id)
    return json({ account, session: sessionPayload(data.session) })
  } catch (refused) {
    await supabase.auth.admin.signOut(token, "local")
    throw refused
  }
}

/** POST /api/client/auth/refresh — { refresh_token } */
export async function refresh(request) {
  const refreshToken = await readRefreshToken(request)
  const { data, error } = await createStatelessClient().auth.refreshSession({
    refresh_token: refreshToken,
  })
  if (error || !data.session)
    throw new ApiError(401, "Session expirée. Reconnectez-vous.")
  const account = await loadClientAccount(
    createStatelessClient(data.session.access_token),
    data.session.user.id,
  )
  return json({ account, session: sessionPayload(data.session) })
}

/** POST /api/client/auth/logout — ferme la session de cet appareil. */
export async function logout(request) {
  const { supabase, token } = await authenticateClient(request)
  await supabase.auth.admin.signOut(token, "local")
  return noContent()
}

/** GET /api/client/auth/me — compte client connecté. */
export async function me(request) {
  const { account } = await authenticateClient(request)
  return json({ account })
}

/**
 * POST /api/client/alertes — { latitude, longitude, accuracy?, message? }
 * Le client et l'heure sont déterminés par le serveur. Un second envoi dans
 * les 30 secondes renvoie la même alerte (double appui, nouvelle tentative).
 */
export async function triggerAlert(request) {
  const { supabase } = await authenticateClient(request)
  const { values } = await readBody(request)
  const data = validate(triggerAlertSchema, values)

  const { data: alert, error } = await supabase.rpc("trigger_alert", {
    p_latitude: data.latitude,
    p_longitude: data.longitude,
    p_accuracy: data.accuracy ?? null,
    p_message: data.message,
  })
  if (error?.code === "42501")
    throw new ApiError(
      403,
      "Votre fiche client n'est plus active. Contactez Africa Security.",
    )
  if (error) throw dbError(error, "L'alerte n'a pas pu être envoyée.")
  revalidatePath("/alertes")
  return json(
    {
      data: {
        id: alert.id,
        reference: alert.reference,
        status: alert.status,
        latitude: alert.latitude,
        longitude: alert.longitude,
        triggered_at: alert.triggered_at,
      },
      message: "Alerte envoyée.",
    },
    201,
  )
}
