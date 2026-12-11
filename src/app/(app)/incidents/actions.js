"use server"

import { randomUUID } from "node:crypto"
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
import { incidentSchema, statusChangeSchema } from "@/lib/validation/incidents"

const WRITERS = ["admin", "operations"]
const BUCKET = "incident-photos"
const MAX_PHOTO = 5 * 1024 * 1024

function refresh(id, siteId) {
  revalidatePath("/incidents")
  if (id) revalidatePath(`/incidents/${id}`)
  if (siteId) revalidatePath(`/sites/${siteId}`)
  revalidatePath("/tableau-de-bord")
}

function photosFrom(formData) {
  const files = formData.getAll("photos").filter(isFile)
  for (const file of files) {
    if (!file.type.startsWith("image/"))
      return { error: "Les photos doivent être des images." }
    if (file.size > MAX_PHOTO)
      return { error: "Chaque photo doit faire 5 Mo maximum." }
  }
  if (files.length > 10) return { error: "10 photos maximum par envoi." }
  return { files }
}

async function uploadPhotos(supabase, id, files) {
  let failed = 0
  for (const file of files) {
    try {
      await uploadFile(
        supabase,
        BUCKET,
        `${id}/${randomUUID()}.${fileExtension(file)}`,
        file,
      )
    } catch {
      failed += 1
    }
  }
  return failed
}

export async function createIncident(formData) {
  await requireRole(...WRITERS)
  const { data, error: invalid } = parseForm(incidentSchema, formData)
  if (invalid) return invalid
  const { files, error: photoError } = photosFrom(formData)
  if (photoError)
    return { ok: false, message: photoError, errors: { photos: photoError } }

  const supabase = await createClient()
  // La référence INC-AAAA-NNNN est générée par la base.
  const { data: incident, error } = await supabase
    .from("incidents")
    .insert({ ...data, reference: "" })
    .select("id, reference")
    .single()
  if (error) return actionError(error, "L'incident n'a pas pu être enregistré.")
  const failed = await uploadPhotos(supabase, incident.id, files)
  refresh(null, data.site_id)
  return success(
    failed
      ? `Incident ${incident.reference} enregistré, mais ${failed} photo(s) n'ont pas pu être envoyées.`
      : `Incident ${incident.reference} enregistré.`,
    { id: incident.id },
  )
}

export async function updateIncident(id, formData) {
  await requireRole(...WRITERS)
  const { data, error: invalid } = parseForm(incidentSchema, formData)
  if (invalid) return invalid
  const { files, error: photoError } = photosFrom(formData)
  if (photoError)
    return { ok: false, message: photoError, errors: { photos: photoError } }
  const supabase = await createClient()
  const { error } = await supabase.from("incidents").update(data).eq("id", id)
  if (error) return actionError(error, "L'incident n'a pas pu être modifié.")
  const failed = await uploadPhotos(supabase, id, files)
  refresh(id, data.site_id)
  return success(
    failed
      ? `Incident enregistré, mais ${failed} photo(s) n'ont pas pu être envoyées.`
      : "Incident enregistré.",
  )
}

export async function changeIncidentStatus(id, formData) {
  await requireRole(...WRITERS)
  const { data, error: invalid } = parseForm(statusChangeSchema, formData)
  if (invalid) return invalid
  const supabase = await createClient()
  const { error } = await supabase.rpc("change_incident_status", {
    p_incident_id: id,
    p_status: data.status,
    p_comment: data.comment,
  })
  if (error) return actionError(error, "Le statut n'a pas pu être modifié.")
  refresh(id)
  return success("Statut mis à jour.")
}

export async function deleteIncidentPhoto(id, path) {
  await requireRole(...WRITERS)
  if (!path.startsWith(`${id}/`))
    return { ok: false, message: "Photo invalide." }
  const supabase = await createClient()
  const { error } = await supabase.storage.from(BUCKET).remove([path])
  if (error) return actionError(error, "La photo n'a pas pu être supprimée.")
  refresh(id)
  return success("Photo supprimée.")
}
