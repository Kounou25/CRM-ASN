import { Info } from "lucide-react"

import { PageHeader } from "@/components/shared/page-header"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { canWrite } from "@/config/permissions"
import { requireModule } from "@/lib/auth"
import { getCompanySettings } from "@/lib/data/settings"
import { formatDateTime } from "@/lib/format"
import { SettingsForm } from "./settings-form"

export const metadata = { title: "Paramètres de l'entreprise" }

export default async function ParametresPage() {
  const user = await requireModule("/parametres")
  const settings = await getCompanySettings()
  const writable = canWrite(user.role, "/parametres")

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Paramètres de l'entreprise"
        description={
          settings?.updated_at
            ? `Dernière modification le ${formatDateTime(settings.updated_at)}.`
            : undefined
        }
      />
      {!writable && (
        <Alert>
          <Info />
          <AlertDescription>
            Consultation uniquement : seul un administrateur peut modifier ces
            informations.
          </AlertDescription>
        </Alert>
      )}
      <SettingsForm settings={settings} readOnly={!writable} />
    </div>
  )
}
