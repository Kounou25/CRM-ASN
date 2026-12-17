import "server-only"

import { revalidatePath } from "next/cache"

import {
  photosFrom,
  removePhotoFrom,
  uploadPhotos as uploadPhotosTo,
} from "@/server/services/photos"

export { photosFrom }

/**
 * Logique métier des incidents, partagée par les Server Actions de
 * l'interface (app/(app)/incidents/actions.js) et par l'API REST
 * (server/controllers/incidents-controller.js).
 * Chaque fonction reçoit le client Supabase de l'utilisateur : le RLS s'applique.
 * Les erreurs Supabase sont renvoyées telles quelles ({ error }) ; l'appelant
 * les traduit (message de formulaire ou réponse HTTP).
 */

export const INCIDENT_WRITERS = ["admin", "operations"]
export const INCIDENT_READERS = ["admin", "operations"]

const BUCKET = "incident-photos"

/** Rafraîchit les pages de l'interface qui affichent les incidents. */
export function refreshIncidentPages(id, siteId) {
  revalidatePath("/incidents")
  if (id) revalidatePath(`/incidents/${id}`)
  if (siteId) revalidatePath(`/sites/${siteId}`)
  revalidatePath("/tableau-de-bord")
}

/** Envoie les photos de l'incident ; renvoie le nombre d'échecs. */
export function uploadPhotos(supabase, id, files) {
  return uploadPhotosTo(supabase, BUCKET, id, files)
}

/** Crée l'incident ; la référence INC-AAAA-NNNN est générée par la base. */
export async function insertIncident(supabase, data, files = []) {
  const { data: incident, error } = await supabase
    .from("incidents")
    .insert({ ...data, reference: "" })
    .select("id, reference")
    .single()
  if (error) return { error }
  const failed = await uploadPhotos(supabase, incident.id, files)
  refreshIncidentPages(null, data.site_id)
  return { incident, failed }
}

/** Modifie les champs donnés ; `found` vaut false si l'incident est introuvable. */
export async function updateIncidentRecord(supabase, id, data, files = []) {
  const { data: rows, error } = await supabase
    .from("incidents")
    .update(data)
    .eq("id", id)
    .select("id, site_id")
  if (error) return { error }
  if (!rows?.length) return { found: false }
  const failed = await uploadPhotos(supabase, id, files)
  refreshIncidentPages(id, rows[0].site_id)
  return { found: true, failed }
}

/** Change le statut (transitions contrôlées et historisées par la base). */
export async function changeStatus(supabase, id, { status, comment }) {
  const { data, error } = await supabase.rpc("change_incident_status", {
    p_incident_id: id,
    p_status: status,
    p_comment: comment ?? null,
  })
  if (error) return { error }
  refreshIncidentPages(id)
  return { incident: data }
}

/** Supprime une photo de l'incident ; `invalid` si le chemin n'est pas le sien. */
export async function removePhoto(supabase, id, path) {
  const result = await removePhotoFrom(supabase, BUCKET, id, path)
  if (!result.invalid && !result.error) refreshIncidentPages(id)
  return result
}
