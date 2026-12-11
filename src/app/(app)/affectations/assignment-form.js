"use client"

import { useState } from "react"

import { DatePicker } from "@/components/shared/date-picker"
import { FormField } from "@/components/shared/form-field"
import { FormActions, FormSheet } from "@/components/shared/form-sheet"
import { MultiSelect } from "@/components/shared/multi-select"
import { SelectField } from "@/components/shared/select-field"
import { useEntityForm } from "@/components/shared/use-entity-form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { todayLocal } from "@/lib/format"
import {
  assignmentCreateSchema,
  assignmentUpdateSchema,
} from "@/lib/validation/assignments"
import { createAssignments, updateAssignment } from "./actions"

function AssignmentForm({ assignment, sites, teams, employees, onDone }) {
  const isEdit = Boolean(assignment)
  const a = assignment ?? {}
  const [siteId, setSiteId] = useState(a.site_id ?? "")
  const site = sites.find((s) => s.value === siteId)
  // Les horaires du site préremplissent ceux de l'affectation.
  const [times, setTimes] = useState({
    start: a.start_time?.slice(0, 5) ?? "",
    end: a.end_time?.slice(0, 5) ?? "",
  })
  const { errors, isPending, onSubmit } = useEntityForm({
    action: isEdit
      ? updateAssignment.bind(null, assignment.id)
      : createAssignments,
    schema: isEdit ? assignmentUpdateSchema : assignmentCreateSchema,
    onSuccess: () => onDone?.(),
  })

  function chooseSite(value) {
    setSiteId(value)
    const next = sites.find((s) => s.value === value)
    if (next && !isEdit)
      setTimes({
        start: next.start_time || times.start,
        end: next.end_time || times.end,
      })
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-1 flex-col">
      <div className="grid gap-4 p-4 sm:grid-cols-2">
        {isEdit ? (
          <FormField
            id="employee_id"
            label="Agent"
            required
            error={errors.employee_id}
            className="sm:col-span-2"
          >
            <SelectField
              id="employee_id"
              name="employee_id"
              options={employees}
              defaultValue={a.employee_id}
            />
          </FormField>
        ) : (
          <FormField
            id="employee_ids"
            label="Agents"
            required
            error={errors.employee_ids}
            className="sm:col-span-2"
          >
            <MultiSelect
              id="employee_ids"
              name="employee_ids"
              options={employees}
              placeholder="Sélectionner un ou plusieurs agents"
              searchPlaceholder="Nom ou matricule"
              invalid={!!errors.employee_ids}
            />
          </FormField>
        )}
        <FormField
          id="site_id"
          label="Site"
          required
          error={errors.site_id}
          className="sm:col-span-2"
        >
          <SelectField
            id="site_id"
            name="site_id"
            options={sites}
            value={siteId}
            onValueChange={chooseSite}
            placeholder={
              sites.length ? "Sélectionner un site actif" : "Aucun site actif"
            }
            invalid={!!errors.site_id}
          />
        </FormField>
        <FormField label="Client">
          <Input
            value={site?.client_name ?? ""}
            readOnly
            disabled
            placeholder="Déduit du site"
          />
        </FormField>
        <FormField id="team_id" label="Équipe" error={errors.team_id}>
          <SelectField
            id="team_id"
            name="team_id"
            options={teams}
            defaultValue={a.team_id ?? undefined}
            allowEmpty
            emptyLabel="Aucune équipe"
          />
        </FormField>
        <FormField
          id="start_date"
          label="Date de début"
          required
          error={errors.start_date}
        >
          <DatePicker
            id="start_date"
            name="start_date"
            defaultValue={a.start_date ?? todayLocal()}
            invalid={!!errors.start_date}
          />
        </FormField>
        <FormField
          id="end_date"
          label="Date de fin"
          error={errors.end_date}
          hint="Laisser vide si l'affectation n'a pas d'échéance."
        >
          <DatePicker
            id="end_date"
            name="end_date"
            defaultValue={a.end_date}
            clearable
            invalid={!!errors.end_date}
          />
        </FormField>
        <FormField
          id="start_time"
          label="Heure de début"
          required
          error={errors.start_time}
        >
          <Input
            id="start_time"
            name="start_time"
            type="time"
            value={times.start}
            onChange={(e) => setTimes((t) => ({ ...t, start: e.target.value }))}
            aria-invalid={!!errors.start_time}
          />
        </FormField>
        <FormField
          id="end_time"
          label="Heure de fin"
          required
          error={errors.end_time}
          hint="Une fin plus tôt que le début correspond à un service de nuit."
        >
          <Input
            id="end_time"
            name="end_time"
            type="time"
            value={times.end}
            onChange={(e) => setTimes((t) => ({ ...t, end: e.target.value }))}
            aria-invalid={!!errors.end_time}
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
            defaultValue={a.notes ?? ""}
          />
        </FormField>
      </div>
      <FormActions
        isPending={isPending}
        onCancel={onDone}
        submitLabel={isEdit ? "Enregistrer" : "Créer"}
      />
    </form>
  )
}

export function AssignmentSheet({
  assignment,
  sites,
  teams,
  employees,
  label,
  icon,
  variant,
  trigger,
  open,
  onOpenChange,
}) {
  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      wide
      title={assignment ? "Modifier l'affectation" : "Nouvelle affectation"}
      triggerLabel={label}
      triggerIcon={icon}
      triggerVariant={variant}
      trigger={trigger}
    >
      {(close) => (
        <AssignmentForm
          assignment={assignment}
          sites={sites}
          teams={teams}
          employees={employees}
          onDone={close}
        />
      )}
    </FormSheet>
  )
}
