"use server"

import { revalidatePath } from "next/cache"

import { actionError, parseForm, success } from "@/lib/actions"
import { requireRole } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"
import {
  assignmentCloseSchema,
  assignmentCreateSchema,
  assignmentUpdateSchema,
} from "@/lib/validation/assignments"

const WRITERS = ["admin", "operations"]

function refresh(siteId) {
  revalidatePath("/affectations")
  revalidatePath("/sites")
  if (siteId) revalidatePath(`/sites/${siteId}`)
  revalidatePath("/tableau-de-bord")
}

export async function createAssignments(formData) {
  await requireRole(...WRITERS)
  const { data, error: invalid } = parseForm(assignmentCreateSchema, formData)
  if (invalid) return invalid
  const supabase = await createClient()
  // Une seule transaction : si un agent est en conflit, rien n'est créé.
  const { data: created, error } = await supabase.rpc("create_assignments", {
    p_employee_ids: data.employee_ids,
    p_site_id: data.site_id,
    p_team_id: data.team_id,
    p_start_date: data.start_date,
    p_end_date: data.end_date,
    p_start_time: data.start_time,
    p_end_time: data.end_time,
    p_notes: data.notes,
  })
  if (error)
    return actionError(error, "Les affectations n'ont pas pu être créées.")
  refresh(data.site_id)
  const n = created?.length ?? data.employee_ids.length
  return success(n > 1 ? `${n} affectations créées.` : "Affectation créée.")
}

export async function updateAssignment(id, formData) {
  await requireRole(...WRITERS)
  const { data, error: invalid } = parseForm(assignmentUpdateSchema, formData)
  if (invalid) return invalid
  const supabase = await createClient()
  const { error } = await supabase.from("assignments").update(data).eq("id", id)
  if (error)
    return actionError(error, "L'affectation n'a pas pu être modifiée.")
  refresh(data.site_id)
  return success("Affectation enregistrée.")
}

export async function closeAssignment(id, formData) {
  await requireRole(...WRITERS)
  const { data, error: invalid } = parseForm(assignmentCloseSchema, formData)
  if (invalid) return invalid
  const supabase = await createClient()
  const { data: current } = await supabase
    .from("assignments")
    .select("start_date, site_id")
    .eq("id", id)
    .maybeSingle()
  if (!current) return { ok: false, message: "Affectation introuvable." }
  if (data.end_date < current.start_date) {
    const message =
      "La date de clôture ne peut pas précéder le début de l'affectation."
    return { ok: false, message, errors: { end_date: message } }
  }
  const { error } = await supabase
    .from("assignments")
    .update({ end_date: data.end_date })
    .eq("id", id)
  if (error)
    return actionError(error, "L'affectation n'a pas pu être clôturée.")
  refresh(current.site_id)
  return success("Affectation clôturée.")
}

export async function deleteAssignment(id) {
  await requireRole(...WRITERS)
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("assignments")
    .delete()
    .eq("id", id)
    .select("site_id")
  if (error)
    return actionError(error, "L'affectation n'a pas pu être supprimée.")
  if (!data?.length) {
    return {
      ok: false,
      message:
        "Seule une affectation qui n'a pas encore commencé peut être supprimée.",
    }
  }
  refresh(data[0].site_id)
  return success("Affectation supprimée.")
}
