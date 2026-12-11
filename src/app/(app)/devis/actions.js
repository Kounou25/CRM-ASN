"use server"

import { revalidatePath } from "next/cache"

import { QUOTE_TRANSITIONS } from "@/config/labels"
import { actionError, parseForm, success } from "@/lib/actions"
import { requireRole } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"
import { quoteSchema } from "@/lib/validation/quotes"

const WRITERS = ["admin", "operations"]

async function save(id, formData) {
  await requireRole(...WRITERS)
  const { data, error: invalid } = parseForm(quoteSchema, formData)
  if (invalid) return invalid
  const { lines, ...quote } = data

  const supabase = await createClient()
  const { data: savedId, error } = await supabase.rpc("save_quote", {
    p_id: id,
    p_quote: quote,
    p_lines: lines,
  })
  if (error) return actionError(error, "Le devis n'a pas pu être enregistré.")

  revalidatePath("/devis")
  revalidatePath(`/devis/${savedId}`)
  if (quote.client_id) revalidatePath(`/clients/${quote.client_id}`)
  return success(id ? "Devis enregistré." : "Devis créé.", { id: savedId })
}

export async function createQuote(formData) {
  return save(null, formData)
}

export async function updateQuote(id, formData) {
  return save(id, formData)
}

export async function setQuoteStatus(id, from, to) {
  await requireRole(...WRITERS)
  if (!QUOTE_TRANSITIONS[from]?.includes(to))
    return { ok: false, message: "Changement de statut non autorisé." }
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("quotes")
    .update({ status: to })
    .eq("id", id)
    .eq("status", from)
    .select("id")
  if (error) return actionError(error, "Le statut n'a pas pu être modifié.")
  if (!data?.length)
    return {
      ok: false,
      message: "Le devis a changé entre-temps. Rechargez la page.",
    }
  revalidatePath("/devis")
  revalidatePath(`/devis/${id}`)
  return success("Statut du devis mis à jour.")
}

export async function duplicateQuote(id) {
  await requireRole(...WRITERS)
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("duplicate_quote", { p_id: id })
  if (error) return actionError(error, "Le devis n'a pas pu être dupliqué.")
  revalidatePath("/devis")
  return success("Copie créée en brouillon.", { id: data })
}

export async function deleteQuote(id) {
  await requireRole(...WRITERS)
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("quotes")
    .delete()
    .eq("id", id)
    .select("id")
  if (error || !data?.length)
    return actionError(error, "Le devis n'a pas pu être supprimé.")
  revalidatePath("/devis")
  return success("Devis supprimé.")
}
