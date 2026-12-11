import "server-only"

import { cache } from "react"

import { createClient } from "@/lib/supabase/server"

/** Paramètres de l'entreprise (ligne unique) avec l'URL publique du logo. */
export const getCompanySettings = cache(async () => {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("company_settings")
    .select(
      "name, logo_path, address, phone, email, city, region, country, updated_at",
    )
    .eq("id", 1)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  const logoUrl = data.logo_path
    ? supabase.storage.from("branding").getPublicUrl(data.logo_path).data
        .publicUrl
    : null
  return { ...data, logoUrl }
})
