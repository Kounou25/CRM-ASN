"use client"

import { Save } from "lucide-react"

import { FormField } from "@/components/shared/form-field"
import { SelectField } from "@/components/shared/select-field"
import { useEntityForm } from "@/components/shared/use-entity-form"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { REGIONS, toOptions } from "@/config/labels"
import { settingsSchema } from "@/lib/validation/settings"
import { updateSettings } from "./actions"

function Section({ title, description, children }) {
  return (
    <section className="grid gap-4 p-4 md:grid-cols-[240px_1fr] md:gap-8 md:p-6">
      <div className="space-y-1">
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="grid content-start gap-4 sm:grid-cols-2">{children}</div>
    </section>
  )
}

export function SettingsForm({ settings, readOnly }) {
  const { errors, isPending, onSubmit } = useEntityForm({
    action: updateSettings,
    schema: settingsSchema,
  })
  const s = settings ?? {}

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="rounded-lg border bg-card"
      encType="multipart/form-data"
    >
      <fieldset disabled={readOnly || isPending} className="contents">
        <Section
          title="Identité"
          description="Nom et logo affichés dans l'application."
        >
          <FormField
            id="name"
            label="Nom de l'entreprise"
            required
            error={errors.name}
            className="sm:col-span-2"
          >
            <Input
              id="name"
              name="name"
              defaultValue={s.name}
              aria-invalid={!!errors.name}
            />
          </FormField>
          <div className="flex items-center gap-4 sm:col-span-2">
            <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted">
              {s.logoUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={s.logoUrl}
                  alt="Logo actuel"
                  className="size-full object-contain"
                />
              ) : (
                <span className="text-xs text-muted-foreground">Aucun</span>
              )}
            </div>
            {!readOnly && (
              <FormField
                id="logo"
                label="Logo"
                error={errors.logo}
                hint="PNG, JPEG, SVG ou WebP, 2 Mo maximum."
                className="flex-1"
              >
                <Input
                  id="logo"
                  name="logo"
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml,image/webp"
                />
              </FormField>
            )}
          </div>
          {!readOnly && s.logo_path && (
            <div className="flex items-center gap-2 sm:col-span-2">
              <Checkbox id="remove_logo" name="remove_logo" value="1" />
              <Label htmlFor="remove_logo" className="font-normal">
                Retirer le logo actuel
              </Label>
            </div>
          )}
        </Section>
        <Separator />
        <Section
          title="Coordonnées"
          description="Adresse et moyens de contact de l'entreprise."
        >
          <FormField
            id="address"
            label="Adresse"
            error={errors.address}
            className="sm:col-span-2"
          >
            <Textarea
              id="address"
              name="address"
              rows={2}
              defaultValue={s.address ?? ""}
            />
          </FormField>
          <FormField id="phone" label="Téléphone" error={errors.phone}>
            <Input
              id="phone"
              name="phone"
              type="tel"
              defaultValue={s.phone ?? ""}
              aria-invalid={!!errors.phone}
            />
          </FormField>
          <FormField id="email" label="Email" error={errors.email}>
            <Input
              id="email"
              name="email"
              type="email"
              defaultValue={s.email ?? ""}
              aria-invalid={!!errors.email}
            />
          </FormField>
          <FormField id="city" label="Ville" error={errors.city}>
            <Input id="city" name="city" defaultValue={s.city ?? ""} />
          </FormField>
          <FormField id="region" label="Région" error={errors.region}>
            <SelectField
              id="region"
              name="region"
              options={toOptions(REGIONS)}
              defaultValue={s.region ?? undefined}
              allowEmpty
              emptyLabel="Non précisée"
              disabled={readOnly}
            />
          </FormField>
          <FormField id="country" label="Pays" required error={errors.country}>
            <Input
              id="country"
              name="country"
              defaultValue={s.country ?? "Niger"}
              aria-invalid={!!errors.country}
            />
          </FormField>
        </Section>
      </fieldset>
      {!readOnly && (
        <div className="flex justify-end border-t p-4">
          <Button type="submit" loading={isPending}>
            <Save />
            {isPending ? "Enregistrement..." : "Enregistrer"}
          </Button>
        </div>
      )}
    </form>
  )
}
