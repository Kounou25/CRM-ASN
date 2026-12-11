"use server"

import { revalidatePath } from "next/cache"

import { actionError, parseForm, success } from "@/lib/actions"
import { requireRole } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"
import { siteSchema } from "@/lib/validation/sites"

const WRITERS = ["admin", "operations"]

export async function createSite(formData) {
  await requireRole(...WRITERS)
  const { data, error: invalid } = parseForm(siteSchema, formData)
  if (invalid) return invalid
  const supabase = await createClient()
  const { data: site, error } = await supabase
    .from("sites")
    .insert(data)
    .select("id")
    .single()
  if (error) return actionError(error, "Le site n'a pas pu être créé.")
  revalidatePath("/sites")
  revalidatePath(`/clients/${data.client_id}`)
  return success("Site créé.", { id: site.id })
}

export async function updateSite(id, formData) {
  await requireRole(...WRITERS)
  const { data, error: invalid } = parseForm(siteSchema, formData)
  if (invalid) return invalid
  const supabase = await createClient()
  const { error } = await supabase.from("sites").update(data).eq("id", id)
  if (error) return actionError(error, "Le site n'a pas pu être modifié.")
  revalidatePath("/sites")
  revalidatePath(`/sites/${id}`)
  return success("Site enregistré.")
}

export async function setSiteStatus(id, status) {
  await requireRole(...WRITERS)
  if (!["actif", "inactif"].includes(status))
    return { ok: false, message: "Statut invalide." }
  const supabase = await createClient()
  const { error } = await supabase.from("sites").update({ status }).eq("id", id)
  if (error) return actionError(error, "Le statut n'a pas pu être modifié.")
  revalidatePath("/sites")
  revalidatePath(`/sites/${id}`)
  return success(status === "actif" ? "Site activé." : "Site désactivé.")
}
