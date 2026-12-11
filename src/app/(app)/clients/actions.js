"use server"

import { revalidatePath } from "next/cache"

import { actionError, parseForm, success } from "@/lib/actions"
import { requireRole } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"
import { clientSchema } from "@/lib/validation/clients"

const WRITERS = ["admin", "operations"]

export async function createClientRecord(formData) {
  await requireRole(...WRITERS)
  const { data, error: invalid } = parseForm(clientSchema, formData)
  if (invalid) return invalid
  const supabase = await createClient()
  const { data: client, error } = await supabase
    .from("clients")
    .insert(data)
    .select("id")
    .single()
  if (error) return actionError(error, "Le client n'a pas pu être créé.")
  revalidatePath("/clients")
  return success("Client créé.", { id: client.id })
}

export async function updateClientRecord(id, formData) {
  await requireRole(...WRITERS)
  const { data, error: invalid } = parseForm(clientSchema, formData)
  if (invalid) return invalid
  const supabase = await createClient()
  const { error } = await supabase.from("clients").update(data).eq("id", id)
  if (error) return actionError(error, "Le client n'a pas pu être modifié.")
  revalidatePath("/clients")
  revalidatePath(`/clients/${id}`)
  return success("Client enregistré.")
}

export async function setClientStatus(id, status) {
  await requireRole(...WRITERS)
  if (!["actif", "inactif"].includes(status))
    return { ok: false, message: "Statut invalide." }
  const supabase = await createClient()
  const { error } = await supabase
    .from("clients")
    .update({ status })
    .eq("id", id)
  if (error) return actionError(error, "Le statut n'a pas pu être modifié.")
  revalidatePath("/clients")
  revalidatePath(`/clients/${id}`)
  return success(status === "actif" ? "Client activé." : "Client désactivé.")
}
