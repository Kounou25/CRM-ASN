import "server-only"

import { cache } from "react"

import { createClient } from "@/lib/supabase/server"
import { decryptSecret } from "./secret"

/**
 * Paramètres de la boîte mail de l'entreprise, côté serveur uniquement.
 * Source principale : Messagerie > Configuration (table mail_settings,
 * administrateur seulement, mot de passe chiffré). Secours : .env.local.
 */

const flag = (value, fallback) =>
  value === undefined || value === "" ? fallback : value === "true"

/** Paramètres enregistrés dans l'application (sans le mot de passe en clair). */
export const getStoredMailSettings = cache(async () => {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("mail_settings")
    .select(
      "imap_host, imap_port, imap_secure, smtp_host, smtp_port, smtp_secure, username, password_encrypted, from_name, from_address, save_sent, updated_at",
    )
    .eq("id", 1)
    .maybeSingle()
  if (error) {
    // Migration pas encore exécutée : on se rabat sur .env.local.
    if (error.code === "42P01" || error.code === "PGRST205") return null
    throw error
  }
  return data
})

function build({
  imapHost,
  imapPort,
  imapSecure,
  smtpHost,
  smtpPort,
  smtpSecure,
  user,
  pass,
  fromName,
  fromAddress,
  saveSent,
  source,
}) {
  return {
    configured: true,
    source,
    address: fromAddress || user,
    fromName: fromName || "Africa Security",
    saveSent,
    imap: {
      host: imapHost,
      port: imapPort,
      secure: imapSecure,
      auth: { user, pass },
    },
    smtp: {
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      auth: { user, pass },
    },
  }
}

/** Configuration à partir de valeurs saisies (aussi utilisé par le test). */
export function configFromSettings(s, pass) {
  return build({
    imapHost: s.imap_host,
    imapPort: Number(s.imap_port) || 993,
    imapSecure: Boolean(s.imap_secure),
    smtpHost: s.smtp_host,
    smtpPort: Number(s.smtp_port) || 465,
    smtpSecure: Boolean(s.smtp_secure),
    user: s.username,
    pass,
    fromName: s.from_name,
    fromAddress: s.from_address,
    saveSent: s.save_sent !== false,
    source: "app",
  })
}

function envConfig() {
  const env = process.env
  const required = [
    "MAIL_IMAP_HOST",
    "MAIL_SMTP_HOST",
    "MAIL_USER",
    "MAIL_PASSWORD",
  ]
  if (required.some((key) => !env[key])) return null
  const imapPort = Number(env.MAIL_IMAP_PORT || 993)
  const smtpPort = Number(env.MAIL_SMTP_PORT || 465)
  return build({
    imapHost: env.MAIL_IMAP_HOST,
    imapPort,
    imapSecure: flag(env.MAIL_IMAP_SECURE, imapPort === 993),
    smtpHost: env.MAIL_SMTP_HOST,
    smtpPort,
    // 465 : TLS direct ; 587 : STARTTLS (secure = false).
    smtpSecure: flag(env.MAIL_SMTP_SECURE, smtpPort === 465),
    user: env.MAIL_USER,
    pass: env.MAIL_PASSWORD,
    fromName: env.MAIL_FROM_NAME,
    fromAddress: env.MAIL_FROM_ADDRESS,
    saveSent: env.MAIL_SAVE_SENT !== "false",
    source: "env",
  })
}

/**
 * Configuration active : celle de l'application si elle est complète,
 * sinon celle de .env.local, sinon { configured: false, reason }.
 */
export const getMailConfig = cache(async () => {
  const stored = await getStoredMailSettings()
  if (
    stored?.imap_host &&
    stored.smtp_host &&
    stored.username &&
    stored.password_encrypted
  ) {
    const pass = decryptSecret(stored.password_encrypted)
    if (pass) return configFromSettings(stored, pass)
    const fallback = envConfig()
    if (fallback) return fallback
    return {
      configured: false,
      reason:
        "Le mot de passe enregistré ne peut plus être déchiffré (clé du serveur modifiée). Ressaisissez-le dans la configuration.",
    }
  }
  return (
    envConfig() ?? {
      configured: false,
      reason:
        "Renseignez le serveur, l'adresse et le mot de passe de la boîte mail dans la configuration.",
    }
  )
})
