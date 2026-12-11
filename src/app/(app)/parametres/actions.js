"use server"

import { revalidatePath } from "next/cache"

import {
  actionError,
  fileExtension,
  isFile,
  parseForm,
  success,
  uploadFile,
} from "@/lib/actions"
import { requireRole } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"
import { settingsSchema } from "@/lib/validation/settings"

const MAX_LOGO = 2 * 1024 * 1024
const LOGO_TYPES = ["image/png", "image/jpeg", "image/svg+xml", "image/webp"]

export async function updateSettings(formData) {
  await requireRole("admin")
  const { data, error: invalid } = parseForm(settingsSchema, formData)
  if (invalid) return invalid

  const logo = formData.get("logo")
  if (isFile(logo)) {
    if (!LOGO_TYPES.includes(logo.type))
      return {
        ok: false,
        message: "Le logo doit être une image PNG, JPEG, SVG ou WebP.",
        errors: { logo: "Format non accepté." },
      }
    if (logo.size > MAX_LOGO)
      return {
        ok: false,
        message: "Le logo ne doit pas dépasser 2 Mo.",
        errors: { logo: "2 Mo maximum." },
      }
  }

  const supabase = await createClient()
  const { data: previous } = await supabase
    .from("company_settings")
    .select("logo_path")
    .eq("id", 1)
    .single()

  const changes = { ...data }
  if (isFile(logo)) {
    try {
      // Nom unique : évite qu'un ancien logo reste en cache dans le navigateur.
      changes.logo_path = await uploadFile(
        supabase,
        "branding",
        `logo-${Date.now()}.${fileExtension(logo)}`,
        logo,
      )
    } catch (error) {
      console.error(error)
      return { ok: false, message: "Le logo n'a pas pu être envoyé." }
    }
  } else if (formData.get("remove_logo") === "1") {
    changes.logo_path = null
  }

  const { error } = await supabase
    .from("company_settings")
    .update(changes)
    .eq("id", 1)
  if (error)
    return actionError(error, "Les paramètres n'ont pas pu être enregistrés.")

  if (
    previous?.logo_path &&
    changes.logo_path !== undefined &&
    previous.logo_path !== changes.logo_path
  ) {
    await supabase.storage.from("branding").remove([previous.logo_path])
  }

  revalidatePath("/", "layout")
  return success("Paramètres enregistrés.")
}
