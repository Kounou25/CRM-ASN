"use client"

import { Pencil } from "lucide-react"

import { FormField } from "@/components/shared/form-field"
import { FormActions, FormSheet } from "@/components/shared/form-sheet"
import { SelectField } from "@/components/shared/select-field"
import { useEntityForm } from "@/components/shared/use-entity-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toOptions } from "@/config/labels"
import { ROLES } from "@/config/permissions"
import { createUserSchema, updateUserSchema } from "@/lib/validation/users"
import { createUser, updateUser } from "./actions"

function UserForm({ user, employees, isSelf, onDone }) {
  const isEdit = Boolean(user)
  const { errors, isPending, onSubmit } = useEntityForm({
    action: isEdit ? updateUser.bind(null, user.id) : createUser,
    schema: isEdit ? updateUserSchema : createUserSchema,
    onSuccess: () => onDone?.(),
  })
  const u = user ?? {}

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-1 flex-col">
      <div className="grid gap-4 p-4">
        <FormField
          id="full_name"
          label="Nom complet"
          required
          error={errors.full_name}
        >
          <Input
            id="full_name"
            name="full_name"
            defaultValue={u.full_name}
            aria-invalid={!!errors.full_name}
          />
        </FormField>
        {isEdit ? (
          <FormField
            id="email"
            label="Email de connexion"
            hint="L'adresse de connexion ne peut pas être modifiée."
          >
            <Input id="email" value={u.email} disabled readOnly />
          </FormField>
        ) : (
          <FormField
            id="email"
            label="Email de connexion"
            required
            error={errors.email}
          >
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="off"
              aria-invalid={!!errors.email}
            />
          </FormField>
        )}
        <FormField
          id="role"
          label="Rôle"
          required
          error={errors.role}
          hint={
            isSelf
              ? "Vous ne pouvez pas modifier votre propre rôle."
              : undefined
          }
        >
          {isSelf && <input type="hidden" name="role" value={u.role} />}
          <SelectField
            id="role"
            name={isSelf ? undefined : "role"}
            options={toOptions(ROLES)}
            defaultValue={u.role}
            disabled={isSelf}
            invalid={!!errors.role}
          />
        </FormField>
        <FormField
          id="employee_id"
          label="Fiche employé associée"
          error={errors.employee_id}
          hint="Facultatif : à renseigner si l'utilisateur fait aussi partie du personnel."
        >
          <SelectField
            id="employee_id"
            name="employee_id"
            options={employees}
            defaultValue={u.employee_id ?? undefined}
            allowEmpty
            emptyLabel="Aucune"
          />
        </FormField>
        <FormField
          id="password"
          label={isEdit ? "Nouveau mot de passe" : "Mot de passe provisoire"}
          required={!isEdit}
          error={errors.password}
          hint={
            isEdit
              ? "Laissez vide pour conserver le mot de passe actuel."
              : "8 caractères minimum."
          }
        >
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
          />
        </FormField>
      </div>
      <FormActions
        isPending={isPending}
        onCancel={onDone}
        submitLabel={isEdit ? "Enregistrer" : "Créer le compte"}
      />
    </form>
  )
}

export function UserSheet({ user, employees, isSelf, label, icon }) {
  // Le compte modifié garde sa fiche employé dans la liste proposée.
  const options =
    user?.employees && !employees.some((e) => e.value === user.employee_id)
      ? [
          {
            value: user.employees.id,
            label: `${user.employees.last_name} ${user.employees.first_name} (${user.employees.matricule})`,
          },
          ...employees,
        ]
      : employees

  return (
    <FormSheet
      title={user ? "Modifier le compte" : "Nouvel utilisateur"}
      description={user?.email}
      triggerLabel={label}
      triggerIcon={icon}
      trigger={
        user ? (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Modifier le compte"
          >
            <Pencil />
          </Button>
        ) : undefined
      }
    >
      {(close) => (
        <UserForm
          user={user}
          employees={options}
          isSelf={isSelf}
          onDone={close}
        />
      )}
    </FormSheet>
  )
}
