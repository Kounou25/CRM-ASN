"use server"

import { revalidatePath } from "next/cache"

import { parseForm, success } from "@/lib/actions"
import { requireRole } from "@/lib/auth"
import { listMessages, MailError, setSeen, trashMessage } from "@/lib/mail/imap"
import { sendMail } from "@/lib/mail/smtp"
import { renderLetterPdf, renderQuotePdf } from "@/lib/pdf/render"
import { MAX_UPLOAD_BYTES, mailSchema } from "@/lib/validation/mail"

// Messagerie : administrateur uniquement.
const ADMIN = "admin"

function mailFailure(error, fallback) {
  if (error instanceof MailError) return { ok: false, message: error.message }
  console.error(error)
  return { ok: false, message: fallback }
}

export async function sendMailAction(formData) {
  await requireRole(ADMIN)
  const { data, error: invalid } = parseForm(mailSchema, formData)
  if (invalid) return invalid

  // Fichiers joints depuis l'ordinateur.
  const files = formData
    .getAll("files")
    .filter((file) => typeof file === "object" && file.size > 0)
  const uploaded = files.reduce((sum, file) => sum + file.size, 0)
  if (uploaded > MAX_UPLOAD_BYTES)
    return {
      ok: false,
      message: "Les fichiers joints dépassent 10 Mo au total.",
      errors: { files: "10 Mo maximum au total." },
    }

  const attachments = []
  try {
    for (const file of files)
      attachments.push({
        filename: file.name,
        contentType: file.type || "application/octet-stream",
        content: Buffer.from(await file.arrayBuffer()),
      })
    // Courriers et devis générés en PDF au moment de l'envoi.
    for (const id of data.letters) {
      const pdf = await renderLetterPdf(id)
      if (!pdf)
        return { ok: false, message: "Un courrier joint est introuvable." }
      attachments.push({
        filename: pdf.filename,
        content: pdf.buffer,
        contentType: "application/pdf",
      })
    }
    for (const id of data.quotes) {
      const pdf = await renderQuotePdf(id)
      if (!pdf) return { ok: false, message: "Un devis joint est introuvable." }
      attachments.push({
        filename: pdf.filename,
        content: pdf.buffer,
        contentType: "application/pdf",
      })
    }
  } catch (error) {
    return mailFailure(error, "Les pièces jointes n'ont pas pu être préparées.")
  }

  try {
    const { savedToSent } = await sendMail({
      to: data.to,
      cc: data.cc,
      subject: data.subject,
      text: data.text,
      attachments,
      inReplyTo: data.in_reply_to,
      references: data.references.split(/\s+/).filter(Boolean),
    })
    revalidatePath("/mails")
    return success(
      savedToSent
        ? "Message envoyé."
        : "Message envoyé. Aucune copie n'a pu être rangée dans « Envoyés ».",
    )
  } catch (error) {
    return mailFailure(error, "Le message n'a pas pu être envoyé.")
  }
}

const validUid = (uid) => Number.isInteger(uid) && uid > 0

export async function markUnread(folder, uid) {
  await requireRole(ADMIN)
  if (!validUid(uid)) return { ok: false, message: "Message introuvable." }
  try {
    await setSeen(folder, uid, false)
    revalidatePath("/mails")
    return success("Message marqué comme non lu.")
  } catch (error) {
    return mailFailure(error, "Le message n'a pas pu être modifié.")
  }
}

export async function deleteMessage(folder, uid) {
  await requireRole(ADMIN)
  if (!validUid(uid)) return { ok: false, message: "Message introuvable." }
  try {
    await trashMessage(folder, uid)
    revalidatePath("/mails")
    return success("Message supprimé.")
  } catch (error) {
    return mailFailure(error, "Le message n'a pas pu être supprimé.")
  }
}

/** Page suivante d'un dossier, pour « Charger plus ». */
export async function loadMoreMessages({ folder, page, q }) {
  await requireRole(ADMIN)
  const pageNumber = Number(page)
  if (typeof folder !== "string" || !folder || !(pageNumber >= 2))
    return { ok: false, message: "Dossier introuvable." }
  try {
    const result = await listMessages({
      folder,
      page: pageNumber,
      q: typeof q === "string" ? q.trim().slice(0, 100) : "",
    })
    return { ok: true, ...result }
  } catch (error) {
    return mailFailure(error, "Les messages suivants n'ont pas pu être lus.")
  }
}
