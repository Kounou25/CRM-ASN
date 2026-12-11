"use client"

import { useRouter } from "@/components/layout/navigation-progress"

import { FormField } from "@/components/shared/form-field"
import { FormActions, FormSheet } from "@/components/shared/form-sheet"
import { SelectField } from "@/components/shared/select-field"
import { useEntityForm } from "@/components/shared/use-entity-form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { teamSchema } from "@/lib/validation/teams"
import { createTeam, updateTeam } from "./actions"

function TeamForm({ team, leaders, onDone }) {
  const router = useRouter()
  const isEdit = Boolean(team)
  const t = team ?? {}
  const { errors, isPending, onSubmit } = useEntityForm({
    action: isEdit ? updateTeam.bind(null, team.id) : createTeam,
    schema: teamSchema,
    onSuccess: (result) => {
      onDone?.()
      if (!isEdit && result.id) router.push(`/equipes/${result.id}`)
    },
  })

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-1 flex-col">
      <div className="grid gap-4 p-4">
        <FormField
          id="name"
          label="Nom de l'équipe"
          required
          error={errors.name}
        >
          <Input
            id="name"
            name="name"
            defaultValue={t.name}
            aria-invalid={!!errors.name}
          />
        </FormField>
        <FormField
          id="description"
          label="Description"
          error={errors.description}
        >
          <Textarea
            id="description"
            name="description"
            rows={3}
            defaultValue={t.description ?? ""}
          />
        </FormField>
        <FormField
          id="leader_id"
          label="Responsable"
          error={errors.leader_id}
          hint="Il est ajouté automatiquement comme membre s'il ne fait partie d'aucune autre équipe."
        >
          <SelectField
            id="leader_id"
            name="leader_id"
            options={leaders}
            defaultValue={t.leader_id ?? undefined}
            allowEmpty
            emptyLabel="Aucun responsable"
          />
        </FormField>
      </div>
      <FormActions
        isPending={isPending}
        onCancel={onDone}
        submitLabel={isEdit ? "Enregistrer" : "Créer l'équipe"}
      />
    </form>
  )
}

export function TeamSheet({ team, leaders, label, icon, variant }) {
  return (
    <FormSheet
      title={team ? "Modifier l'équipe" : "Nouvelle équipe"}
      triggerLabel={label}
      triggerIcon={icon}
      triggerVariant={variant}
    >
      {(close) => <TeamForm team={team} leaders={leaders} onDone={close} />}
    </FormSheet>
  )
}
