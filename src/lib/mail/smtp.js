import "server-only"

import nodemailer from "nodemailer"
import MailComposer from "nodemailer/lib/mail-composer"

import { getMailConfig } from "./config"
import { MailError, saveToSent } from "./imap"

function createTransport(config) {
  return nodemailer.createTransport({
    ...config.smtp,
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 60_000,
  })
}

function smtpError(error) {
  return new MailError(
    error.code === "EAUTH"
      ? "Identifiants refusés par le serveur d'envoi (SMTP). Vérifiez l'adresse et le mot de passe."
      : error.responseCode >= 500
        ? `Envoi refusé par le serveur : ${error.response ?? error.message}`
        : "Connexion au serveur d'envoi (SMTP) impossible. Vérifiez le serveur et le port.",
  )
}

/** Test de connexion SMTP avec des paramètres donnés (page Configuration). */
export async function testSmtp(config) {
  const transport = createTransport(config)
  try {
    await transport.verify()
  } catch (error) {
    console.error(error)
    throw smtpError(error)
  } finally {
    transport.close()
  }
}

function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
}

/** Version HTML simple du texte saisi (paragraphes et retours à la ligne). */
function textToHtml(text) {
  const body = escapeHtml(text)
    .split(/\n\s*\n/)
    .map((p) => `<p style="margin:0 0 12px">${p.replaceAll("\n", "<br>")}</p>`)
    .join("")
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#0f172a">${body}</div>`
}

/**
 * Envoie un message depuis la boîte de l'entreprise, puis en garde une copie
 * dans « Envoyés » (option désactivable si le serveur le fait déjà, comme Gmail).
 */
export async function sendMail({
  to,
  cc,
  subject,
  text,
  attachments = [],
  inReplyTo,
  references,
}) {
  const config = await getMailConfig()
  if (!config.configured) throw new MailError("Messagerie non configurée.")

  const message = {
    from: { name: config.fromName, address: config.address },
    to,
    cc: cc?.length ? cc : undefined,
    subject,
    text,
    html: textToHtml(text),
    attachments,
    inReplyTo: inReplyTo || undefined,
    references: references?.length ? references : undefined,
  }
  const raw = await new MailComposer(message).compile().build()

  const transport = createTransport(config)
  try {
    await transport.sendMail({
      envelope: { from: config.address, to: [...to, ...(cc ?? [])] },
      raw,
    })
  } catch (error) {
    console.error(error)
    throw smtpError(error)
  } finally {
    transport.close()
  }

  let savedToSent = false
  if (config.saveSent) {
    try {
      savedToSent = await saveToSent(raw)
    } catch (error) {
      // Le message est parti : on ne bloque pas pour la copie.
      console.error(error)
    }
  }
  return { savedToSent }
}
