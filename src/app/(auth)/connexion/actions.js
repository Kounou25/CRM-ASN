"use server"

import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import { fieldErrors, signInSchema } from "@/lib/validation/auth"

export async function signIn(_previousState, formData) {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  })
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) }
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data)
  if (error) {
    return {
      message:
        error.code === "user_banned"
          ? "Ce compte est désactivé. Contactez un administrateur."
          : "Email ou mot de passe incorrect.",
    }
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_active")
    .eq("id", data.user.id)
    .maybeSingle()

  if (!profile?.is_active) {
    await supabase.auth.signOut()
    return { message: "Ce compte est désactivé. Contactez un administrateur." }
  }

  redirect("/tableau-de-bord")
}
