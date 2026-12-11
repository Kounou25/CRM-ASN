"use client"

import { useRouter } from "@/components/layout/navigation-progress"

import { FormField } from "@/components/shared/form-field"
import { FormActions, FormSheet } from "@/components/shared/form-sheet"
import { SelectField } from "@/components/shared/select-field"
import { useEntityForm } from "@/components/shared/use-entity-form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { CLIENT_TYPES, REGIONS, toOptions } from "@/config/labels"
import { clientSchema } from "@/lib/validation/clients"
import { createClientRecord, updateClientRecord } from "./actions"

function ClientForm({ client, onDone }) {
  const router = useRouter()
  const isEdit = Boolean(client)
  const { errors, isPending, onSubmit } = useEntityForm({
    action: isEdit
      ? updateClientRecord.bind(null, client.id)
      : createClientRecord,
    schema: clientSchema,
    onSuccess: (result) => {
      onDone?.()
      if (!isEdit && result.id) router.push(`/clients/${result.id}`)
    },
  })
  const c = client ?? {}

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-1 flex-col">
      <div className="grid gap-4 p-4 sm:grid-cols-2">
        <FormField
          id="client_type"
          label="Type de client"
          required
          error={errors.client_type}
        >
          <SelectField
            id="client_type"
            name="client_type"
            options={toOptions(CLIENT_TYPES)}
            defaultValue={c.client_type ?? "entreprise"}
          />
        </FormField>
        <FormField
          id="name"
          label="Raison sociale ou nom complet"
          required
          error={errors.name}
        >
          <Input
            id="name"
            name="name"
            defaultValue={c.name}
            aria-invalid={!!errors.name}
          />
        </FormField>
        <FormField
          id="contact_name"
          label="Contact principal"
          error={errors.contact_name}
        >
          <Input
            id="contact_name"
            name="contact_name"
            defaultValue={c.contact_name ?? ""}
          />
        </FormField>
        <FormField id="phone" label="Téléphone" error={errors.phone}>
          <Input
            id="phone"
            name="phone"
            type="tel"
            defaultValue={c.phone ?? ""}
            aria-invalid={!!errors.phone}
          />
        </FormField>
        <FormField
          id="email"
          label="Email"
          error={errors.email}
          className="sm:col-span-2"
        >
          <Input
            id="email"
            name="email"
            type="email"
            defaultValue={c.email ?? ""}
            aria-invalid={!!errors.email}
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
            defaultValue={c.address ?? ""}
          />
        </FormField>
        <FormField id="city" label="Ville" error={errors.city}>
          <Input id="city" name="city" defaultValue={c.city ?? ""} />
        </FormField>
        <FormField id="region" label="Région" error={errors.region}>
          <SelectField
            id="region"
            name="region"
            options={toOptions(REGIONS)}
            defaultValue={c.region ?? undefined}
            allowEmpty
            emptyLabel="Non précisée"
          />
        </FormField>
        <FormField
          id="notes"
          label="Observations"
          error={errors.notes}
          className="sm:col-span-2"
        >
          <Textarea
            id="notes"
            name="notes"
            rows={3}
            defaultValue={c.notes ?? ""}
          />
        </FormField>
      </div>
      <FormActions
        isPending={isPending}
        onCancel={onDone}
        submitLabel={isEdit ? "Enregistrer" : "Créer le client"}
      />
    </form>
  )
}

export function ClientSheet({ client, label, icon, variant }) {
  return (
    <FormSheet
      wide
      title={client ? "Modifier le client" : "Nouveau client"}
      description="Les champs marqués d'un astérisque sont obligatoires."
      triggerLabel={label}
      triggerIcon={icon}
      triggerVariant={variant}
    >
      {(close) => <ClientForm client={client} onDone={close} />}
    </FormSheet>
  )
}
