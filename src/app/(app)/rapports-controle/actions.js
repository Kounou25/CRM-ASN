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
import { reportSchema } from "@/lib/validation/reports"

const WRITERS = ["admin", "operations"]
const MAX_PHOTO = 5 * 1024 * 1024
const BUCKET = "control-report-photos"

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

async function uploadPhotos(supabase, reportId, files) {
  let failed = 0
  for (const file of files) {
    try {
      await uploadFile(
        supabase,
        BUCKET,
        `${reportId}/${randomUUID()}.${fileExtension(file)}`,
        file,
      )
    } catch {
      failed += 1
    }
  }
  return failed
}

/** Agents attendus sur le site au moment du contrôle (depuis les affectations). */
export async function loadExpectedAgents(siteId, localDateTimeValue) {
  await requireRole(...WRITERS)
  if (
    !siteId ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(localDateTimeValue ?? "")
  )
    return []
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("expected_agents", {
    p_site_id: siteId,
    p_at: `${localDateTimeValue}:00+01:00`,
  })
  if (error) return []
  return data
}

export async function createReport(formData) {
  const user = await requireRole(...WRITERS)
  const { data, error: invalid } = parseForm(reportSchema, formData)
  if (invalid) return invalid
  const { files, error: photoError } = photosFrom(formData)
  if (photoError)
    return { ok: false, message: photoError, errors: { photos: photoError } }

  const supabase = await createClient()
  const { agents, ...report } = data
  const { data: created, error } = await supabase
    .from("control_reports")
    .insert({ ...report, created_by: user.id })
    .select("id")
    .single()
  if (error) return actionError(error, "Le rapport n'a pas pu être enregistré.")

  const { error: agentsError } = await supabase
    .from("control_report_agents")
    .insert(agents.map((a) => ({ ...a, report_id: created.id })))
  if (agentsError) {
    await supabase.from("control_reports").delete().eq("id", created.id)
    return actionError(
      agentsError,
      "Les agents du rapport n'ont pas pu être enregistrés.",
    )
  }

  const failed = await uploadPhotos(supabase, created.id, files)
  revalidatePath("/rapports-controle")
  revalidatePath(`/sites/${report.site_id}`)
  return success(
    failed
      ? `Rapport enregistré, mais ${failed} photo(s) n'ont pas pu être envoyées.`
      : "Rapport enregistré.",
    { id: created.id },
  )
}

export async function updateReport(id, formData) {
  await requireRole(...WRITERS)
  const { data, error: invalid } = parseForm(reportSchema, formData)
  if (invalid) return invalid
  const { files, error: photoError } = photosFrom(formData)
  if (photoError)
    return { ok: false, message: photoError, errors: { photos: photoError } }

  const supabase = await createClient()
  const { agents, ...report } = data
  // Le RLS limite la modification à l'administrateur et à l'auteur du rapport.
  const { data: updated, error } = await supabase
    .from("control_reports")
    .update(report)
    .eq("id", id)
    .select("id")
  if (error) return actionError(error, "Le rapport n'a pas pu être modifié.")
  if (!updated?.length)
    return {
      ok: false,
      message: "Vous ne pouvez modifier que vos propres rapports.",
    }

  const { error: deleteError } = await supabase
    .from("control_report_agents")
    .delete()
    .eq("report_id", id)
  if (deleteError)
    return actionError(deleteError, "Les agents n'ont pas pu être mis à jour.")
  const { error: agentsError } = await supabase
    .from("control_report_agents")
    .insert(agents.map((a) => ({ ...a, report_id: id })))
  if (agentsError)
    return actionError(agentsError, "Les agents n'ont pas pu être mis à jour.")

  const failed = await uploadPhotos(supabase, id, files)
  revalidatePath("/rapports-controle")
  revalidatePath(`/rapports-controle/${id}`)
  return success(
    failed
      ? `Rapport enregistré, mais ${failed} photo(s) n'ont pas pu être envoyées.`
      : "Rapport enregistré.",
    { id },
  )
}

export async function deleteReportPhoto(reportId, path) {
  await requireRole(...WRITERS)
  if (!path.startsWith(`${reportId}/`))
    return { ok: false, message: "Photo invalide." }
  const supabase = await createClient()
  const { error } = await supabase.storage.from(BUCKET).remove([path])
  if (error) return actionError(error, "La photo n'a pas pu être supprimée.")
  revalidatePath(`/rapports-controle/${reportId}`)
  return success("Photo supprimée.")
}

export async function deleteReport(id) {
  await requireRole("admin")
  const supabase = await createClient()
  const { data: files } = await supabase.storage.from(BUCKET).list(id)
  const { data, error } = await supabase
    .from("control_reports")
    .delete()
    .eq("id", id)
    .select("id")
  if (error || !data?.length)
    return actionError(error, "Le rapport n'a pas pu être supprimé.")
  if (files?.length)
    await supabase.storage
      .from(BUCKET)
      .remove(files.map((f) => `${id}/${f.name}`))
  revalidatePath("/rapports-controle")
  return success("Rapport supprimé.")
}
