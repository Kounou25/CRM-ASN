"use client"

import { useRouter } from "@/components/layout/navigation-progress"

import { FormField } from "@/components/shared/form-field"
import { FormActions, FormSheet } from "@/components/shared/form-sheet"
import { SelectField } from "@/components/shared/select-field"
import { useEntityForm } from "@/components/shared/use-entity-form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  INCIDENT_CATEGORIES,
  INCIDENT_SEVERITIES,
  toOptions,
} from "@/config/labels"
import { toLocalInputValue } from "@/lib/format"
import { incidentSchema } from "@/lib/validation/incidents"
import { createIncident, updateIncident } from "./actions"

function IncidentForm({ incident, sites, employees, onDone }) {
  const router = useRouter()
  const isEdit = Boolean(incident)
  const i = incident ?? {}
  const { errors, isPending, onSubmit } = useEntityForm({
    action: isEdit ? updateIncident.bind(null, incident.id) : createIncident,
    schema: incidentSchema,
    onSuccess: (result) => {
      onDone?.()
      if (!isEdit && result.id) router.push(`/incidents/${result.id}`)
    },
  })

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-1 flex-col">
      <div className="grid gap-4 p-4 sm:grid-cols-2">
        <FormField
          id="title"
          label="Titre"
          required
          error={errors.title}
          className="sm:col-span-2"
        >
          <Input
            id="title"
            name="title"
            defaultValue={i.title}
            aria-invalid={!!errors.title}
          />
        </FormField>
        <FormField
          id="category"
          label="Catégorie"
          required
          error={errors.category}
        >
          <SelectField
            id="category"
            name="category"
            options={toOptions(INCIDENT_CATEGORIES)}
            defaultValue={i.category}
            invalid={!!errors.category}
          />
        </FormField>
        <FormField
          id="severity"
          label="Gravité"
          required
          error={errors.severity}
        >
          <SelectField
            id="severity"
            name="severity"
            options={toOptions(INCIDENT_SEVERITIES)}
            defaultValue={i.severity ?? "moyen"}
            invalid={!!errors.severity}
          />
        </FormField>
        <FormField
          id="site_id"
          label="Site concerné"
          required
          error={errors.site_id}
        >
          <SelectField
            id="site_id"
            name="site_id"
            options={sites}
            defaultValue={i.site_id}
            placeholder="Sélectionner un site"
            invalid={!!errors.site_id}
          />
        </FormField>
        <FormField
          id="occurred_at"
          label="Date et heure"
          required
          error={errors.occurred_at}
        >
          <Input
            id="occurred_at"
            name="occurred_at"
            type="datetime-local"
            defaultValue={toLocalInputValue(i.occurred_at)}
            aria-invalid={!!errors.occurred_at}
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
            rows={4}
            defaultValue={i.description ?? ""}
          />
        </FormField>
        <FormField
          id="reporter_employee_id"
          label="Signalé par (employé)"
          error={errors.reporter_employee_id}
        >
          <SelectField
            id="reporter_employee_id"
            name="reporter_employee_id"
            options={employees}
            defaultValue={i.reporter_employee_id ?? undefined}
            allowEmpty
            emptyLabel="Aucun employé"
          />
        </FormField>
        <FormField
          id="reporter_name"
          label="Ou nom de la personne"
          error={errors.reporter_name}
          hint="Par exemple un client ou un riverain."
        >
          <Input
            id="reporter_name"
            name="reporter_name"
            defaultValue={i.reporter_name ?? ""}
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
            defaultValue={i.notes ?? ""}
          />
        </FormField>
        <FormField
          id="photos"
          label="Photos"
          error={errors.photos}
          hint="Facultatives. Images de 5 Mo maximum, 10 par envoi."
          className="sm:col-span-2"
        >
          <Input
            id="photos"
            name="photos"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
          />
        </FormField>
      </div>
      <FormActions
        isPending={isPending}
        onCancel={onDone}
        submitLabel={isEdit ? "Enregistrer" : "Déclarer l'incident"}
      />
    </form>
  )
}

export function IncidentSheet({
  incident,
  sites,
  employees,
  label,
  icon,
  variant,
}) {
  return (
    <FormSheet
      wide
      title={
        incident ? `Modifier ${incident.reference}` : "Déclarer un incident"
      }
      triggerLabel={label}
      triggerIcon={icon}
      triggerVariant={variant}
    >
      {(close) => (
        <IncidentForm
          incident={incident}
          sites={sites}
          employees={employees}
          onDone={close}
        />
      )}
    </FormSheet>
  )
}
