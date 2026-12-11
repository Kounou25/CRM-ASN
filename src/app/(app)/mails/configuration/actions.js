"use server"

import { revalidatePath } from "next/cache"

import { actionError, parseForm, success } from "@/lib/actions"
import { requireRole } from "@/lib/auth"
import { configFromSettings, getStoredMailSettings } from "@/lib/mail/config"
import { MailError, testImap } from "@/lib/mail/imap"
import { canEncrypt, decryptSecret, encryptSecret } from "@/lib/mail/secret"
import { testSmtp } from "@/lib/mail/smtp"
import { createClient } from "@/lib/supabase/server"
import { mailSettingsSchema } from "@/lib/validation/mail"

const ADMIN = "admin"

export async function saveMailSettings(formData) {
  await requireRole(ADMIN)
  const { data, error: invalid } = parseForm(mailSettingsSchema, formData)
  if (invalid) return invalid
  const { password, ...settings } = data

  const stored = await getStoredMailSettings()
  if (stored === null)
    return {
      ok: false,
      message:
        "La table de configuration n'existe pas encore : exécutez la migration 20261209000200_mail_settings.sql dans Supabase.",
    }
  if (!password && !stored.password_encrypted)
    return {
      ok: false,
      message: "Vérifiez les champs signalés.",
      errors: { password: "Mot de passe : champ obligatoire." },
    }

  const update = { ...settings }
  if (password) {
    if (!canEncrypt())
      return {
        ok: false,
        message:
          "Clé de chiffrement absente sur le serveur (SUPABASE_SECRET_KEY ou MAIL_ENCRYPTION_KEY).",
      }
    update.password_encrypted = encryptSecret(password)
  }

  const supabase = await createClient()
  const { data: saved, error } = await supabase
    .from("mail_settings")
    .update(update)
    .eq("id", 1)
    .select("id")
  if (error || !saved?.length)
    return actionError(error, "La configuration n'a pas pu être enregistrée.")

  revalidatePath("/mails", "layout")
  return success("Configuration de la messagerie enregistrée.")
}

/** Teste la réception (IMAP) et l'envoi (SMTP) avec les valeurs du formulaire. */
export async function testMailSettings(formData) {
  await requireRole(ADMIN)
  const { data, error: invalid } = parseForm(mailSettingsSchema, formData)
  if (invalid) return invalid

  let password = data.password
  if (!password) {
    const stored = await getStoredMailSettings()
    password = decryptSecret(stored?.password_encrypted)
  }
  if (!password)
    return {
      ok: false,
      message: "Saisissez le mot de passe pour tester la connexion.",
      errors: { password: "Mot de passe : champ obligatoire." },
    }

  const config = configFromSettings(data, password)
  const run = async (fn) => {
    try {
      await fn(config)
      return { ok: true }
    } catch (error) {
      if (!(error instanceof MailError)) console.error(error)
      return {
        ok: false,
        message:
          error instanceof MailError ? error.message : "Erreur inattendue.",
      }
    }
  }
  const [imap, smtp] = await Promise.all([run(testImap), run(testSmtp)])
  const ok = imap.ok && smtp.ok
  return {
    ok,
    message: ok
      ? "Connexion réussie en réception et en envoi."
      : "La connexion a échoué. Voir le détail ci-dessous.",
    results: { imap, smtp },
  }
}
