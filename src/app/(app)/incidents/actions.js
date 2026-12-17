"use server"

import { actionError, parseForm, success } from "@/lib/actions"
import { requireRole } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"
import { incidentSchema, statusChangeSchema } from "@/lib/validation/incidents"
import {
  INCIDENT_WRITERS,
  changeStatus,
  insertIncident,
  photosFrom,
  removePhoto,
  updateIncidentRecord,
} from "@/server/services/incidents"

export async function createIncident(formData) {
  await requireRole(...INCIDENT_WRITERS)
  const { data, error: invalid } = parseForm(incidentSchema, formData)
  if (invalid) return invalid
  const { files, error: photoError } = photosFrom(formData)
  if (photoError)
    return { ok: false, message: photoError, errors: { photos: photoError } }

  const supabase = await createClient()
  const { incident, failed, error } = await insertIncident(
    supabase,
    data,
    files,
  )
  if (error) return actionError(error, "L'incident n'a pas pu être enregistré.")
  return success(
    failed
      ? `Incident ${incident.reference} enregistré, mais ${failed} photo(s) n'ont pas pu être envoyées.`
      : `Incident ${incident.reference} enregistré.`,
    { id: incident.id },
  )
}

export async function updateIncident(id, formData) {
  await requireRole(...INCIDENT_WRITERS)
  const { data, error: invalid } = parseForm(incidentSchema, formData)
  if (invalid) return invalid
  const { files, error: photoError } = photosFrom(formData)
  if (photoError)
    return { ok: false, message: photoError, errors: { photos: photoError } }
  const supabase = await createClient()
  const { found, failed, error } = await updateIncidentRecord(
    supabase,
    id,
    data,
    files,
  )
  if (error) return actionError(error, "L'incident n'a pas pu être modifié.")
  if (!found) return { ok: false, message: "Incident introuvable." }
  return success(
    failed
      ? `Incident enregistré, mais ${failed} photo(s) n'ont pas pu être envoyées.`
      : "Incident enregistré.",
  )
}

export async function changeIncidentStatus(id, formData) {
  await requireRole(...INCIDENT_WRITERS)
  const { data, error: invalid } = parseForm(statusChangeSchema, formData)
  if (invalid) return invalid
  const supabase = await createClient()
  const { error } = await changeStatus(supabase, id, data)
  if (error) return actionError(error, "Le statut n'a pas pu être modifié.")
  return success("Statut mis à jour.")
}

export async function deleteIncidentPhoto(id, path) {
  await requireRole(...INCIDENT_WRITERS)
  const supabase = await createClient()
  const { invalid, error } = await removePhoto(supabase, id, path)
  if (invalid) return { ok: false, message: "Photo invalide." }
  if (error) return actionError(error, "La photo n'a pas pu être supprimée.")
  return success("Photo supprimée.")
}
