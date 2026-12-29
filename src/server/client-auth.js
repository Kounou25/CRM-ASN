import "server-only"

import { bearerToken, createStatelessClient } from "@/server/auth"
import { ApiError } from "@/server/http"

/**
 * Compte mobile du client et sa fiche, ou ApiError 403.
 * Ces comptes n'ont pas de profil : ils n'ouvrent ni l'administration
 * ni les autres endpoints de l'API.
 */
export async function loadClientAccount(supabase, userId) {
  const { data: account, error } = await supabase
    .from("client_accounts")
    .select("user_id, email, is_active")
    .eq("user_id", userId)
    .maybeSingle()
  if (error) throw error
  if (!account?.is_active)
    throw new ApiError(
      403,
      "Ce compte client est inactif ou inconnu. Contactez Africa Security.",
    )
  return { id: account.user_id, email: account.email }
}

/** Authentifie l'application mobile du client (jeton Bearer uniquement). */
export async function authenticateClient(request) {
  const token = bearerToken(request)
  if (!token) throw new ApiError(401, "Session absente. Connectez-vous.")
  const supabase = createStatelessClient(token)
  const { data, error } = await supabase.auth
    .getClaims(token)
    .catch(() => ({ data: null, error: true }))
  const userId = data?.claims?.sub
  if (error || !userId)
    throw new ApiError(401, "Session expirée. Reconnectez-vous.")
  const account = await loadClientAccount(supabase, userId)
  return { supabase, account, token }
}
