"use server"

import { actionError, parseForm, success } from "@/lib/actions"
import { requireRole } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"
import { reportSchema } from "@/lib/validation/reports"
import {
  REPORT_DELETERS,
  REPORT_WRITERS,
  deleteReportRecord,
  expectedAgents,
  insertReport,
  photosFrom,
  removeReportPhoto,
  updateReportRecord,
} from "@/server/services/reports"

/** Agents attendus sur le site au moment du contrôle (depuis les affectations). */
export async function loadExpectedAgents(siteId, localDateTimeValue) {
  await requireRole(...REPORT_WRITERS)
  const supabase = await createClient()
  const { agents, error } = await expectedAgents(
    supabase,
    siteId,
    localDateTimeValue,
  )
  return error ? [] : agents
}

export async function createReport(formData) {
  const user = await requireRole(...REPORT_WRITERS)
  const { data, error: invalid } = parseForm(reportSchema, formData)
  if (invalid) return invalid
  const { files, error: photoError } = photosFrom(formData)
  if (photoError)
    return { ok: false, message: photoError, errors: { photos: photoError } }

  const supabase = await createClient()
  const { report, failed, error, agentsFailed } = await insertReport(
    supabase,
    user.id,
    data,
    files,
  )
  if (error)
    return actionError(
      error,
      agentsFailed
        ? "Les agents du rapport n'ont pas pu être enregistrés."
        : "Le rapport n'a pas pu être enregistré.",
    )
  return success(
    failed
      ? `Rapport enregistré, mais ${failed} photo(s) n'ont pas pu être envoyées.`
      : "Rapport enregistré.",
    { id: report.id },
  )
}

export async function updateReport(id, formData) {
  await requireRole(...REPORT_WRITERS)
  const { data, error: invalid } = parseForm(reportSchema, formData)
  if (invalid) return invalid
  const { files, error: photoError } = photosFrom(formData)
  if (photoError)
    return { ok: false, message: photoError, errors: { photos: photoError } }

  const supabase = await createClient()
  const { failed, error, agentsFailed, notFound, forbidden } =
    await updateReportRecord(supabase, id, data, files)
  if (error)
    return actionError(
      error,
      agentsFailed
        ? "Les agents n'ont pas pu être mis à jour."
        : "Le rapport n'a pas pu être modifié.",
    )
  if (notFound) return { ok: false, message: "Rapport introuvable." }
  if (forbidden)
    return {
      ok: false,
      message: "Vous ne pouvez modifier que vos propres rapports.",
    }
  return success(
    failed
      ? `Rapport enregistré, mais ${failed} photo(s) n'ont pas pu être envoyées.`
      : "Rapport enregistré.",
    { id },
  )
}

export async function deleteReportPhoto(reportId, path) {
  await requireRole(...REPORT_WRITERS)
  const supabase = await createClient()
  const { invalid, error } = await removeReportPhoto(supabase, reportId, path)
  if (invalid) return { ok: false, message: "Photo invalide." }
  if (error) return actionError(error, "La photo n'a pas pu être supprimée.")
  return success("Photo supprimée.")
}

export async function deleteReport(id) {
  await requireRole(...REPORT_DELETERS)
  const supabase = await createClient()
  const { error, notFound } = await deleteReportRecord(supabase, id)
  if (error || notFound)
    return actionError(error, "Le rapport n'a pas pu être supprimé.")
  return success("Rapport supprimé.")
}
