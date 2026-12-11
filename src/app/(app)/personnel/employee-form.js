"use client"

import { useRouter } from "@/components/layout/navigation-progress"

import { DatePicker } from "@/components/shared/date-picker"
import { FormField } from "@/components/shared/form-field"
import { FormActions } from "@/components/shared/form-sheet"
import { SelectField } from "@/components/shared/select-field"
import { useEntityForm } from "@/components/shared/use-entity-form"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { GENDERS, JOB_FUNCTIONS, toOptions } from "@/config/labels"
import { employeeSchema } from "@/lib/validation/employees"
import { createEmployee, updateEmployee } from "./actions"

export function EmployeeForm({ employee, onDone }) {
  const router = useRouter()
  const isEdit = Boolean(employee)
  const action = isEdit
    ? updateEmployee.bind(null, employee.id)
    : createEmployee
  const { errors, isPending, onSubmit } = useEntityForm({
    action,
    schema: employeeSchema,
    onSuccess: (result) => {
      onDone?.()
      if (!isEdit && result.id) router.push(`/personnel/${result.id}`)
    },
  })
  const e = employee ?? {}

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-1 flex-col">
      <div className="grid gap-4 p-4 sm:grid-cols-2">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase sm:col-span-2">
          Informations personnelles
        </p>
        <FormField id="last_name" label="Nom" required error={errors.last_name}>
          <Input
            id="last_name"
            name="last_name"
            defaultValue={e.last_name}
            aria-invalid={!!errors.last_name}
          />
        </FormField>
        <FormField
          id="first_name"
          label="Prénom"
          required
          error={errors.first_name}
        >
          <Input
            id="first_name"
            name="first_name"
            defaultValue={e.first_name}
            aria-invalid={!!errors.first_name}
          />
        </FormField>
        <FormField id="gender" label="Sexe" required error={errors.gender}>
          <SelectField
            id="gender"
            name="gender"
            options={toOptions(GENDERS)}
            defaultValue={e.gender}
            invalid={!!errors.gender}
          />
        </FormField>
        <FormField
          id="birth_date"
          label="Date de naissance"
          error={errors.birth_date}
        >
          <DatePicker
            id="birth_date"
            name="birth_date"
            defaultValue={e.birth_date}
            clearable
            invalid={!!errors.birth_date}
          />
        </FormField>
        <FormField id="phone" label="Téléphone" error={errors.phone}>
          <Input
            id="phone"
            name="phone"
            type="tel"
            defaultValue={e.phone ?? ""}
            aria-invalid={!!errors.phone}
          />
        </FormField>
        <FormField
          id="photo"
          label="Photo"
          error={errors.photo}
          hint="Image, 2 Mo maximum."
        >
          <Input
            id="photo"
            name="photo"
            type="file"
            accept="image/png,image/jpeg,image/webp"
          />
        </FormField>
        {isEdit && e.photo_path && (
          <div className="flex items-center gap-2 sm:col-span-2">
            <Checkbox id="remove_photo" name="remove_photo" value="1" />
            <Label htmlFor="remove_photo" className="font-normal">
              Retirer la photo actuelle
            </Label>
          </div>
        )}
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
            defaultValue={e.address ?? ""}
          />
        </FormField>

        <p className="pt-2 text-xs font-medium tracking-wide text-muted-foreground uppercase sm:col-span-2">
          Informations professionnelles
        </p>
        <FormField
          id="matricule"
          label="Matricule"
          hint={
            isEdit
              ? "Attribué automatiquement, non modifiable."
              : "Attribué automatiquement à l'enregistrement (ex. ASN-1220261)."
          }
        >
          <Input
            id="matricule"
            value={e.matricule ?? ""}
            placeholder="Automatique"
            readOnly
            disabled
          />
        </FormField>
        <FormField
          id="job_function"
          label="Fonction"
          required
          error={errors.job_function}
        >
          <SelectField
            id="job_function"
            name="job_function"
            options={toOptions(JOB_FUNCTIONS)}
            defaultValue={e.job_function ?? "agent_securite"}
            invalid={!!errors.job_function}
          />
        </FormField>
        <FormField
          id="hire_date"
          label="Date de recrutement"
          required
          error={errors.hire_date}
        >
          <DatePicker
            id="hire_date"
            name="hire_date"
            defaultValue={e.hire_date}
            invalid={!!errors.hire_date}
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
            defaultValue={e.notes ?? ""}
          />
        </FormField>
      </div>
      <FormActions
        isPending={isPending}
        onCancel={onDone}
        submitLabel={isEdit ? "Enregistrer" : "Créer l'employé"}
      />
    </form>
  )
}
