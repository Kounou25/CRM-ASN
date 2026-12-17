import "server-only"

import { createClient as createSupabaseClient } from "@supabase/supabase-js"

import { createClient as createCookieClient } from "@/lib/supabase/server"
import { ApiError } from "@/server/http"

const PROFILE_FIELDS = "id, full_name, email, role, is_active, employee_id"
const SAFE_METHODS = ["GET", "HEAD", "OPTIONS"]

/** Jeton « Authorization: Bearer <access_token> », ou null. */
export function bearerToken(request) {
  const header = request.headers.get("authorization") ?? ""
  const match = header.match(/^Bearer\s+(\S+)$/i)
  return match ? match[1] : null
}

/**
 * Client Supabase sans cookie (application mobile, client externe).
 * Avec un jeton, il agit au nom de l'utilisateur : le RLS s'applique.
 */
export function createStatelessClient(accessToken) {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      ...(accessToken
        ? { global: { headers: { Authorization: `Bearer ${accessToken}` } } }
        : {}),
    },
  )
}

/**
 * Avec la session cookie du navigateur, refuse les écritures venant d'une
 * autre origine (protection CSRF ; le jeton Bearer n'en a pas besoin).
 */
function assertSameOrigin(request) {
  if (SAFE_METHODS.includes(request.method)) return
  const origin = request.headers.get("origin")
  if (!origin) return
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host")
  let originHost = null
  try {
    originHost = new URL(origin).host
  } catch {}
  if (originHost !== host) throw new ApiError(403, "Origine non autorisée.")
}

/** Profil actif de l'utilisateur, ou ApiError 403. */
export async function loadActiveProfile(supabase, userId) {
  const { data: profile } = await supabase
    .from("profiles")
    .select(PROFILE_FIELDS)
    .eq("id", userId)
    .maybeSingle()
  if (!profile?.is_active) {
    throw new ApiError(
      403,
      "Ce compte est désactivé. Contactez un administrateur.",
    )
  }
  return profile
}

/**
 * Authentifie une requête d'API, par jeton Bearer ou par cookie de session.
 * `roles` : rôles autorisés (voir config/permissions). Renvoie
 * { supabase, user, token } ; le client Supabase agit au nom de l'utilisateur.
 */
export async function authenticate(request, { roles } = {}) {
  const token = bearerToken(request)
  if (!token) assertSameOrigin(request)
  const supabase = token
    ? createStatelessClient(token)
    : await createCookieClient()

  // getClaims lève une exception sur un jeton mal formé : traité comme absent.
  const { data, error } = await supabase.auth
    .getClaims(token ?? undefined)
    .catch(() => ({ data: null, error: true }))
  const userId = data?.claims?.sub
  if (error || !userId) {
    throw new ApiError(401, "Session absente ou expirée. Reconnectez-vous.")
  }

  const user = await loadActiveProfile(supabase, userId)
  if (roles && !roles.includes(user.role)) {
    throw new ApiError(403, "Action non autorisée pour votre rôle.")
  }
  return { supabase, user, token }
}
