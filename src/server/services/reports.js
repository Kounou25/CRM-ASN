import "server-only"

import { revalidatePath } from "next/cache"

import {
  photosFrom,
  removePhotoFrom,
  uploadPhotos as uploadPhotosTo,
} from "@/server/services/photos"

export { photosFrom }

/**
 * Logique métier des rapports de contrôle, partagée par les Server Actions
 * (app/(app)/rapports-controle/actions.js) et par l'API REST
 * (server/controllers/reports-controller.js).
 * Chaque fonction reçoit le client Supabase de l'utilisateur : le RLS s'applique
 * (lecture admin + operations ; modification par l'admin ou l'auteur ;
 * suppression par l'admin). Les erreurs Supabase sont renvoyées ({ error }).
 */

export const REPORT_READERS = ["admin", "operations"]
export const REPORT_WRITERS = ["admin", "operations"]
export const REPORT_DELETERS = ["admin"]

const BUCKET = "control-report-photos"
const LOCAL_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/

export function refreshReportPages(id, siteId) {
  revalidatePath("/rapports-controle")
  if (id) revalidatePath(`/rapports-controle/${id}`)
  if (siteId) revalidatePath(`/sites/${siteId}`)
}

export function uploadPhotos(supabase, id, files) {
  return uploadPhotosTo(supabase, BUCKET, id, files)
}

/**
 * Agents attendus sur un site à un instant donné (d'après les affectations).
 * `localDateTime` : AAAA-MM-JJTHH:MM, heure du Niger.
 */
export async function expectedAgents(supabase, siteId, localDateTime) {
  if (!siteId || !LOCAL_DATE_TIME.test(localDateTime ?? ""))
    return { agents: [] }
  const { data, error } = await supabase.rpc("expected_agents", {
    p_site_id: siteId,
    p_at: `${localDateTime}:00+01:00`,
  })
  if (error) return { error }
  return { agents: data ?? [] }
}

/** Crée le rapport et ses agents (annule le rapport si les agents échouent). */
export async function insertReport(supabase, userId, data, files = []) {
  const { agents, ...report } = data
  const { data: created, error } = await supabase
    .from("control_reports")
    .insert({ ...report, created_by: userId })
    .select("id")
    .single()
  if (error) return { error }

  const { error: agentsError } = await supabase
    .from("control_report_agents")
    .insert(agents.map((a) => ({ ...a, report_id: created.id })))
  if (agentsError) {
    await supabase.from("control_reports").delete().eq("id", created.id)
    return { error: agentsError, agentsFailed: true }
  }

  const failed = await uploadPhotos(supabase, created.id, files)
  refreshReportPages(null, report.site_id)
  return { report: created, failed }
}

/** Le rapport existe-t-il (visible pour cet utilisateur) ? */
async function reportExists(supabase, id) {
  const { data } = await supabase
    .from("control_reports")
    .select("id")
    .eq("id", id)
    .maybeSingle()
  return Boolean(data)
}

/**
 * Modifie le rapport. Les champs absents de `data` restent inchangés ;
 * si `data.agents` est fourni, la liste des agents est remplacée.
 * Renvoie `notFound` ou `forbidden` (rapport d'un autre auteur) le cas échéant.
 */
export async function updateReportRecord(supabase, id, data, files = []) {
  const { agents, ...report } = data
  let siteId = null

  if (Object.keys(report).length > 0) {
    const { data: rows, error } = await supabase
      .from("control_reports")
      .update(report)
      .eq("id", id)
      .select("id, site_id")
    if (error) return { error }
    if (!rows?.length)
      return (await reportExists(supabase, id))
        ? { forbidden: true }
        : { notFound: true }
    siteId = rows[0].site_id
  } else if (!(await reportExists(supabase, id))) {
    return { notFound: true }
  }

  if (agents) {
    const { data: removed, error: deleteError } = await supabase
      .from("control_report_agents")
      .delete()
      .eq("report_id", id)
      .select("id")
    if (deleteError) return { error: deleteError, agentsFailed: true }
    const { error: agentsError } = await supabase
      .from("control_report_agents")
      .insert(agents.map((a) => ({ ...a, report_id: id })))
    if (agentsError) {
      // Rien n'a été supprimé ni ajouté : le RLS a refusé (rapport d'un autre auteur).
      if (!removed?.length && agentsError.code === "42501")
        return { forbidden: true }
      return { error: agentsError, agentsFailed: true }
    }
  }

  const failed = await uploadPhotos(supabase, id, files)
  refreshReportPages(id, siteId)
  return { failed }
}

/** Supprime le rapport, ses agents (cascade) et ses photos. */
export async function deleteReportRecord(supabase, id) {
  const { data: files } = await supabase.storage.from(BUCKET).list(id)
  const { data, error } = await supabase
    .from("control_reports")
    .delete()
    .eq("id", id)
    .select("id")
  if (error) return { error }
  if (!data?.length) return { notFound: true }
  if (files?.length)
    await supabase.storage
      .from(BUCKET)
      .remove(files.map((f) => `${id}/${f.name}`))
  refreshReportPages()
  return {}
}

export async function removeReportPhoto(supabase, id, path) {
  const result = await removePhotoFrom(supabase, BUCKET, id, path)
  if (!result.invalid && !result.error) refreshReportPages(id)
  return result
}
