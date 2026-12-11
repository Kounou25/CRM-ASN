import "server-only"

import { fieldErrors, formValues } from "@/lib/validation/common"

/** Valide un FormData avec un schéma Zod. */
export function parseForm(schema, formData) {
  const parsed = schema.safeParse(formValues(formData))
  if (!parsed.success) {
    return {
      error: {
        ok: false,
        message: "Vérifiez les champs signalés.",
        errors: fieldErrors(parsed.error),
      },
    }
  }
  return { data: parsed.data }
}

/** Traduit une erreur Supabase / PostgreSQL en message lisible. */
export function actionError(error, fallback = "L'opération a échoué.") {
  if (!error) return { ok: false, message: fallback }
  // Règles métier levées par les triggers : message déjà rédigé en français.
  if (error.code === "P0001" || error.code === "P0002") {
    return { ok: false, message: error.message }
  }
  if (error.code === "23505") {
    return { ok: false, message: uniqueMessage(error) }
  }
  if (error.code === "23503") {
    return {
      ok: false,
      message:
        "Cet élément est lié à d'autres données et ne peut pas être modifié ainsi.",
    }
  }
  if (error.code === "42501" || error.code === "PGRST301") {
    return { ok: false, message: "Action non autorisée pour votre rôle." }
  }
  console.error(error)
  return { ok: false, message: fallback }
}

function uniqueMessage(error) {
  const detail = `${error.message} ${error.details ?? ""}`
  if (detail.includes("matricule")) return "Ce matricule est déjà utilisé."
  if (detail.includes("teams_name")) return "Une équipe porte déjà ce nom."
  if (detail.includes("sites_client_id_name"))
    return "Ce client a déjà un site portant ce nom."
  if (detail.includes("employee_id"))
    return "Cet employé est déjà lié à un autre élément."
  return "Cette valeur existe déjà."
}

export function success(message, extra = {}) {
  return { ok: true, message, ...extra }
}

/** Envoie un fichier image ou PDF dans un bucket ; renvoie son chemin. */
export async function uploadFile(supabase, bucket, path, file) {
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, file, { upsert: true, contentType: file.type })
  if (error) throw error
  return path
}

export function isFile(value) {
  return value && typeof value === "object" && "size" in value && value.size > 0
}

export function fileExtension(file) {
  const fromName = file.name?.split(".").pop()?.toLowerCase()
  return fromName && fromName.length <= 5 ? fromName : "bin"
}
