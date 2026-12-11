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
import { documentSchema, employeeSchema } from "@/lib/validation/employees"

const WRITERS = ["admin", "rh"]
const MAX_PHOTO = 2 * 1024 * 1024
const MAX_DOCUMENT = 10 * 1024 * 1024

function checkPhoto(photo) {
  if (!isFile(photo)) return null
  if (!photo.type.startsWith("image/")) return "La photo doit être une image."
  if (photo.size > MAX_PHOTO) return "La photo ne doit pas dépasser 2 Mo."
  return null
}

/**
 * Matricule automatique : ASN-<mois sur 2 chiffres><année><numéro d'ordre>.
 * Exemple : ASN-1220261 = 1er agent créé en décembre 2026.
 * Le numéro repart à 1 chaque mois.
 */
function matriculePrefix(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, "0")
  return `ASN-${month}${date.getFullYear()}`
}

async function nextMatriculeNumber(supabase, prefix) {
  const { data, error } = await supabase
    .from("employees")
    .select("matricule")
    .like("matricule", `${prefix}%`)
  if (error) throw error
  let max = 0
  for (const row of data ?? []) {
    const rest = row.matricule.slice(prefix.length)
    if (/^\d+$/.test(rest)) max = Math.max(max, Number(rest))
  }
  return max + 1
}

/**
 * Crée l'employé avec le prochain matricule libre. Le matricule est unique en
 * base : si deux créations simultanées prennent le même numéro, la seconde est
 * refusée par PostgreSQL et on réessaie avec le numéro suivant.
 */
async function insertWithMatricule(supabase, data) {
  const prefix = matriculePrefix()
  let number = await nextMatriculeNumber(supabase, prefix)
  let result
  for (let attempt = 0; attempt < 10; attempt++) {
    result = await supabase
      .from("employees")
      .insert({ ...data, matricule: `${prefix}${number}` })
      .select("id, matricule")
      .single()
    const duplicate =
      result.error?.code === "23505" &&
      `${result.error.message} ${result.error.details ?? ""}`.includes(
        "matricule",
      )
    if (!duplicate) return result
    number = Math.max(number + 1, await nextMatriculeNumber(supabase, prefix))
  }
  return result
}

async function savePhoto(supabase, employeeId, photo) {
  const path = `${employeeId}/photo-${Date.now()}.${fileExtension(photo)}`
  await uploadFile(supabase, "employee-photos", path, photo)
  return path
}

export async function createEmployee(formData) {
  await requireRole(...WRITERS)
  const { data, error: invalid } = parseForm(employeeSchema, formData)
  if (invalid) return invalid
  const photo = formData.get("photo")
  const photoError = checkPhoto(photo)
  if (photoError)
    return { ok: false, message: photoError, errors: { photo: photoError } }

  const supabase = await createClient()
  let inserted
  try {
    inserted = await insertWithMatricule(supabase, data)
  } catch (err) {
    return actionError(err, "L'employé n'a pas pu être créé.")
  }
  const { data: employee, error } = inserted
  if (error) return actionError(error, "L'employé n'a pas pu être créé.")

  if (isFile(photo)) {
    try {
      const path = await savePhoto(supabase, employee.id, photo)
      await supabase
        .from("employees")
        .update({ photo_path: path })
        .eq("id", employee.id)
    } catch {
      revalidatePath("/personnel")
      return success(
        `Employé créé (matricule ${employee.matricule}), mais la photo n'a pas pu être envoyée.`,
        { id: employee.id },
      )
    }
  }

  revalidatePath("/personnel")
  return success(`Employé créé : matricule ${employee.matricule}.`, {
    id: employee.id,
  })
}

export async function updateEmployee(id, formData) {
  await requireRole(...WRITERS)
  const { data, error: invalid } = parseForm(employeeSchema, formData)
  if (invalid) return invalid
  const photo = formData.get("photo")
  const photoError = checkPhoto(photo)
  if (photoError)
    return { ok: false, message: photoError, errors: { photo: photoError } }

  const supabase = await createClient()
  const { data: previous } = await supabase
    .from("employees")
    .select("photo_path")
    .eq("id", id)
    .maybeSingle()

  const changes = { ...data }
  if (isFile(photo)) {
    try {
      changes.photo_path = await savePhoto(supabase, id, photo)
    } catch {
      return { ok: false, message: "La photo n'a pas pu être envoyée." }
    }
  } else if (formData.get("remove_photo") === "1") {
    changes.photo_path = null
  }

  const { error } = await supabase
    .from("employees")
    .update(changes)
    .eq("id", id)
  if (error) return actionError(error, "L'employé n'a pas pu être modifié.")

  if (
    previous?.photo_path &&
    changes.photo_path !== undefined &&
    previous.photo_path !== changes.photo_path
  ) {
    await supabase.storage.from("employee-photos").remove([previous.photo_path])
  }

  revalidatePath("/personnel")
  revalidatePath(`/personnel/${id}`)
  return success("Fiche employé enregistrée.")
}

const STATUS_MESSAGES = {
  actif: "Employé réactivé.",
  inactif: "Employé désactivé.",
  archive: "Employé archivé.",
}

export async function setEmployeeStatus(id, status) {
  await requireRole(...WRITERS)
  if (!STATUS_MESSAGES[status])
    return { ok: false, message: "Statut invalide." }
  const supabase = await createClient()
  const { error } = await supabase
    .from("employees")
    .update({ status })
    .eq("id", id)
  if (error) return actionError(error, "Le statut n'a pas pu être modifié.")
  revalidatePath("/personnel")
  revalidatePath(`/personnel/${id}`)
  return success(STATUS_MESSAGES[status])
}

export async function addEmployeeDocument(employeeId, formData) {
  await requireRole(...WRITERS)
  const { data, error: invalid } = parseForm(documentSchema, formData)
  if (invalid) return invalid
  const file = formData.get("file")
  if (!isFile(file)) {
    return {
      ok: false,
      message: "Choisissez un fichier.",
      errors: { file: "Choisissez un fichier." },
    }
  }
  if (file.size > MAX_DOCUMENT) {
    return {
      ok: false,
      message: "Le fichier ne doit pas dépasser 10 Mo.",
      errors: { file: "10 Mo maximum." },
    }
  }
  if (
    !["application/pdf", "image/png", "image/jpeg", "image/webp"].includes(
      file.type,
    )
  ) {
    return {
      ok: false,
      message: "Formats acceptés : PDF, PNG, JPEG, WebP.",
      errors: { file: "Format non accepté." },
    }
  }

  const supabase = await createClient()
  const path = `${employeeId}/${randomUUID()}.${fileExtension(file)}`
  try {
    await uploadFile(supabase, "employee-documents", path, file)
  } catch {
    return { ok: false, message: "Le fichier n'a pas pu être envoyé." }
  }
  const { error } = await supabase.from("employee_documents").insert({
    employee_id: employeeId,
    title: data.title,
    doc_type: data.doc_type,
    file_path: path,
    file_size: file.size,
    mime_type: file.type,
  })
  if (error) {
    await supabase.storage.from("employee-documents").remove([path])
    return actionError(error, "Le document n'a pas pu être enregistré.")
  }
  revalidatePath(`/personnel/${employeeId}`)
  return success("Document ajouté.")
}

export async function deleteEmployeeDocument(documentId) {
  await requireRole(...WRITERS)
  const supabase = await createClient()
  const { data: doc, error } = await supabase
    .from("employee_documents")
    .delete()
    .eq("id", documentId)
    .select("employee_id, file_path")
    .maybeSingle()
  if (error || !doc)
    return actionError(error, "Le document n'a pas pu être supprimé.")
  await supabase.storage.from("employee-documents").remove([doc.file_path])
  revalidatePath(`/personnel/${doc.employee_id}`)
  return success("Document supprimé.")
}
