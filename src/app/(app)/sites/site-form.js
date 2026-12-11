"use client"

import { useState } from "react"
import { useRouter } from "@/components/layout/navigation-progress"

import { FormField } from "@/components/shared/form-field"
import { FormActions, FormSheet } from "@/components/shared/form-sheet"
import { SelectField } from "@/components/shared/select-field"
import { useEntityForm } from "@/components/shared/use-entity-form"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { REGIONS, WEEK_DAYS, toOptions } from "@/config/labels"
import { siteSchema } from "@/lib/validation/sites"
import { createSite, updateSite } from "./actions"

function SiteForm({ site, clients, defaultClientId, onDone }) {
  const router = useRouter()
  const isEdit = Boolean(site)
  const s = site ?? {}
  const [days, setDays] = useState(s.service_days ?? [1, 2, 3, 4, 5, 6, 7])
  const { errors, isPending, onSubmit } = useEntityForm({
    action: isEdit ? updateSite.bind(null, site.id) : createSite,
    schema: siteSchema,
    onSuccess: (result) => {
      onDone?.()
      if (!isEdit && result.id) router.push(`/sites/${result.id}`)
    },
  })

  function toggleDay(day, checked) {
    setDays((current) =>
      checked
        ? [...new Set([...current, day])].sort()
        : current.filter((d) => d !== day),
    )
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-1 flex-col">
      <div className="grid gap-4 p-4 sm:grid-cols-2">
        <FormField
          id="client_id"
          label="Client"
          required
          error={errors.client_id}
          className="sm:col-span-2"
        >
          <SelectField
            id="client_id"
            name="client_id"
            options={clients}
            defaultValue={s.client_id ?? defaultClientId}
            placeholder={
              clients.length
                ? "Sélectionner un client actif"
                : "Aucun client actif"
            }
            invalid={!!errors.client_id}
          />
        </FormField>
        <FormField id="name" label="Nom du site" required error={errors.name}>
          <Input
            id="name"
            name="name"
            defaultValue={s.name}
            aria-invalid={!!errors.name}
          />
        </FormField>
        <FormField
          id="surveillance_type"
          label="Type de surveillance"
          error={errors.surveillance_type}
        >
          <Input
            id="surveillance_type"
            name="surveillance_type"
            defaultValue={s.surveillance_type ?? ""}
            placeholder="Ex. Gardiennage statique"
          />
        </FormField>
        <FormField
          id="description"
          label="Description"
          error={errors.description}
          className="sm:col-span-2"
        >
          <Textarea
            id="description"
            name="description"
            rows={2}
            defaultValue={s.description ?? ""}
          />
        </FormField>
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
          />
        </FormField>
        <FormField
          id="contact_name"
          label="Contact sur place"
          error={errors.contact_name}
        >
          <Input
            id="contact_name"
            name="contact_name"
            defaultValue={s.contact_name ?? ""}
          />
        </FormField>
        <FormField
          id="contact_phone"
          label="Téléphone du contact"
          error={errors.contact_phone}
        >
          <Input
            id="contact_phone"
            name="contact_phone"
            type="tel"
            defaultValue={s.contact_phone ?? ""}
            aria-invalid={!!errors.contact_phone}
          />
        </FormField>

        <p className="pt-2 text-xs font-medium tracking-wide text-muted-foreground uppercase sm:col-span-2">
          Service
        </p>
        <FormField
          id="required_headcount"
          label="Effectif requis"
          required
          error={errors.required_headcount}
        >
          <Input
            id="required_headcount"
            name="required_headcount"
            type="number"
            min={1}
            max={500}
            defaultValue={s.required_headcount ?? 1}
            aria-invalid={!!errors.required_headcount}
          />
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField
            id="service_start_time"
            label="Début"
            error={errors.service_start_time}
          >
            <Input
              id="service_start_time"
              name="service_start_time"
              type="time"
              defaultValue={s.service_start_time?.slice(0, 5) ?? ""}
            />
          </FormField>
          <FormField
            id="service_end_time"
            label="Fin"
            error={errors.service_end_time}
          >
            <Input
              id="service_end_time"
              name="service_end_time"
              type="time"
              defaultValue={s.service_end_time?.slice(0, 5) ?? ""}
            />
          </FormField>
        </div>
        <FormField
          label="Jours de service"
          required
          error={errors.service_days}
          className="sm:col-span-2"
        >
          <input type="hidden" name="service_days" value={days.join(",")} />
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {Object.entries(WEEK_DAYS).map(([value, label]) => {
              const day = Number(value)
              return (
                <div key={value} className="flex items-center gap-1.5">
                  <Checkbox
                    id={`day-${value}`}
                    checked={days.includes(day)}
                    onCheckedChange={(checked) =>
                      toggleDay(day, checked === true)
                    }
                  />
                  <Label htmlFor={`day-${value}`} className="font-normal">
                    {label}
                  </Label>
                </div>
              )
            })}
          </div>
        </FormField>
      </div>
      <FormActions
        isPending={isPending}
        onCancel={onDone}
        submitLabel={isEdit ? "Enregistrer" : "Créer le site"}
      />
    </form>
  )
}

export function SiteSheet({
  site,
  clients,
  label,
  icon,
  variant,
  defaultOpen,
  defaultClientId,
}) {
  return (
    <FormSheet
      wide
      defaultOpen={defaultOpen}
      title={site ? "Modifier le site" : "Nouveau site"}
      triggerLabel={label}
      triggerIcon={icon}
      triggerVariant={variant}
    >
      {(close) => (
        <SiteForm
          site={site}
          clients={clients}
          defaultClientId={defaultClientId}
          onDone={close}
        />
      )}
    </FormSheet>
  )
}
