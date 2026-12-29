"use server"

import { revalidatePath } from "next/cache"

import { actionError, parseForm, success } from "@/lib/actions"
import { moduleWrite } from "@/config/permissions"
import { requireRole } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"
import { alertStatusSchema } from "@/lib/validation/alerts"

export async function changeAlertStatus(id, formData) {
  await requireRole(...moduleWrite["/alertes"])
  const { data, error: invalid } = parseForm(alertStatusSchema, formData)
  if (invalid) return invalid
  const supabase = await createClient()
  const { error } = await supabase.rpc("change_alert_status", {
    p_alert_id: id,
    p_status: data.status,
    p_comment: data.comment,
  })
  if (error) return actionError(error, "Le statut n'a pas pu être modifié.")
  revalidatePath("/alertes")
  revalidatePath(`/alertes/${id}`)
  return success("Statut mis à jour.")
}
