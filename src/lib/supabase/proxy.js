import { NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"

// L'API gère elle-même l'authentification (cookie ou jeton Bearer) et
// répond 401 en JSON : pas de redirection vers la page de connexion.
const PUBLIC_PATHS = ["/connexion", "/deconnexion", "/api/"]

/** Rafraîchit la session Supabase et redirige selon l'état de connexion. */
export async function updateSession(request) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  // Ne rien exécuter entre createServerClient et getClaims().
  const { data } = await supabase.auth.getClaims()
  const isAuthenticated = Boolean(data?.claims?.sub)
  const { pathname } = request.nextUrl
  const isPublic = PUBLIC_PATHS.some((path) => pathname.startsWith(path))

  if (!isAuthenticated && !isPublic) {
    return redirectWithCookies(request, supabaseResponse, "/connexion")
  }

  return supabaseResponse
}

function redirectWithCookies(request, supabaseResponse, pathname) {
  const url = request.nextUrl.clone()
  url.pathname = pathname
  url.search = ""
  const response = NextResponse.redirect(url)
  supabaseResponse.cookies
    .getAll()
    .forEach((cookie) => response.cookies.set(cookie))
  return response
}
