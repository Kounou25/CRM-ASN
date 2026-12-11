"use server"

import { revalidatePath } from "next/cache"

import { actionError, parseForm, success } from "@/lib/actions"
import { requireRole } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"
import { letterSchema } from "@/lib/validation/letters"

const WRITERS = ["admin", "operations"]

function refresh(id, clientIds = []) {
  revalidatePath("/courriers")
  if (id) revalidatePath(`/courriers/${id}`)
  for (const clientId of clientIds.filter(Boolean))
    revalidatePath(`/clients/${clientId}`)
}

export async function createLetter(formData) {
  await requireRole(...WRITERS)
  const { data, error: invalid } = parseForm(letterSchema, formData)
  if (invalid) return invalid

  const supabase = await createClient()
  const { data: created, error } = await supabase
    .from("letters")
    .insert(data)
    .select("id")
    .single()
  if (error) return actionError(error, "Le courrier n'a pas pu être créé.")

  refresh(created.id, [data.client_id])
  return success("Courrier créé.", { id: created.id })
}

export async function updateLetter(id, formData) {
  await requireRole(...WRITERS)
  const { data, error: invalid } = parseForm(letterSchema, formData)
  if (invalid) return invalid

  const supabase = await createClient()
  const { data: updated, error } = await supabase
    .from("letters")
    .update(data)
    .eq("id", id)
    .select("id")
  if (error || !updated?.length)
    return actionError(error, "Le courrier n'a pas pu être enregistré.")

  refresh(id, [data.client_id])
  return success("Courrier enregistré.", { id })
}

export async function duplicateLetter(id) {
  await requireRole(...WRITERS)
  const supabase = await createClient()
  const { data: source, error: readError } = await supabase
    .from("letters")
    .select(
      "client_id, recipient_name, recipient_contact, recipient_address, place, subject, salutation, body, closing, signatory_name, signatory_title",
    )
    .eq("id", id)
    .maybeSingle()
  if (readError || !source)
    return actionError(readError, "Le courrier n'a pas pu être dupliqué.")

  // La copie prend la date du jour (valeur par défaut de la base).
  const { data, error } = await supabase
    .from("letters")
    .insert(source)
    .select("id")
    .single()
  if (error) return actionError(error, "Le courrier n'a pas pu être dupliqué.")

  refresh(data.id, [source.client_id])
  return success("Copie du courrier créée.", { id: data.id })
}

export async function deleteLetter(id) {
  await requireRole(...WRITERS)
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("letters")
    .delete()
    .eq("id", id)
    .select("id, client_id")
  if (error || !data?.length)
    return actionError(error, "Le courrier n'a pas pu être supprimé.")
  refresh(null, [data[0].client_id])
  return success("Courrier supprimé.")
}
