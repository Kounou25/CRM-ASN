import { BackLink } from "@/components/shared/back-link"
import { PageHeader } from "@/components/shared/page-header"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { requireModule } from "@/lib/auth"
import { formatDateTime } from "@/lib/format"
import { getMailConfig, getStoredMailSettings } from "@/lib/mail/config"
import { canEncrypt } from "@/lib/mail/secret"
import { MailSettingsForm } from "./settings-form"

export const metadata = { title: "Configuration de la messagerie" }

export default async function MailSettingsPage() {
  await requireModule("/mails")
  const [stored, active] = await Promise.all([
    getStoredMailSettings(),
    getMailConfig(),
  ])

  // Le mot de passe (même chiffré) ne quitte jamais le serveur.
  const settings = stored
    ? {
        imap_host: stored.imap_host ?? "",
        imap_port: stored.imap_port,
        imap_secure: stored.imap_secure,
        smtp_host: stored.smtp_host ?? "",
        smtp_port: stored.smtp_port,
        smtp_secure: stored.smtp_secure,
        username: stored.username ?? "",
        from_name: stored.from_name ?? "",
        from_address: stored.from_address ?? "",
        save_sent: stored.save_sent,
        hasPassword: Boolean(stored.password_encrypted),
        updated_at: stored.updated_at,
      }
    : null

  return (
    <div className="flex flex-col gap-4">
      <BackLink href="/mails">Messagerie</BackLink>
      <PageHeader title="Configuration de la messagerie" />

      {!stored && (
        <Alert variant="destructive">
          <AlertTitle>Migration à exécuter</AlertTitle>
          <AlertDescription>
            Exécutez{" "}
            <code>supabase/migrations/20261209000200_mail_settings.sql</code>{" "}
            dans l&apos;éditeur SQL de Supabase, puis rechargez la page.
          </AlertDescription>
        </Alert>
      )}
      {stored && !canEncrypt() && (
        <Alert variant="destructive">
          <AlertTitle>Clé de chiffrement absente</AlertTitle>
          <AlertDescription>
            Le serveur ne trouve ni <code>SUPABASE_SECRET_KEY</code> ni{" "}
            <code>MAIL_ENCRYPTION_KEY</code> dans <code>.env.local</code> : le
            mot de passe ne peut pas être enregistré.
          </AlertDescription>
        </Alert>
      )}
      {stored && active.configured && active.source === "env" && (
        <Alert>
          <AlertTitle>Paramètres actuels : fichier .env.local</AlertTitle>
          <AlertDescription>
            La messagerie utilise pour l&apos;instant les variables MAIL_* du
            serveur. Dès que cette configuration sera complète, elle prendra le
            relais.
          </AlertDescription>
        </Alert>
      )}

      {settings && (
        <MailSettingsForm
          settings={settings}
          updatedAt={
            settings.updated_at && settings.hasPassword
              ? formatDateTime(settings.updated_at)
              : null
          }
        />
      )}
    </div>
  )
}
