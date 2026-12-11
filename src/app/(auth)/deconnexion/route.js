import { NextResponse } from "next/server"

import { createClient } from "@/lib/supabase/server"

/** Ferme la session puis renvoie vers la page de connexion. */
export async function GET(request) {
  const supabase = await createClient()
  await supabase.auth.signOut()

  const url = new URL("/connexion", request.url)
  const reason = request.nextUrl.searchParams.get("raison")
  if (reason) url.searchParams.set("raison", reason)
  return NextResponse.redirect(url)
}
