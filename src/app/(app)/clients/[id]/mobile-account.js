"use client"

import { KeyRound, Plus } from "lucide-react"

import { ConfirmAction } from "@/components/shared/confirm-action"
import { Section, SectionEmpty } from "@/components/shared/detail-grid"
import { FormField } from "@/components/shared/form-field"
import { FormActions, FormSheet } from "@/components/shared/form-sheet"
import { StatusBadge } from "@/components/shared/status-badge"
import { useEntityForm } from "@/components/shared/use-entity-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  createClientAccountSchema,
  resetClientPasswordSchema,
} from "@/lib/validation/client-accounts"
import {
  createClientAccount,
  resetClientPassword,
  setClientAccountActive,
} from "./account-actions"

function AccountForm({ clientId, account, defaultEmail, onDone }) {
  const { errors, isPending, onSubmit } = useEntityForm({
    action: (account ? resetClientPassword : createClientAccount).bind(
      null,
      clientId,
    ),
    schema: account ? resetClientPasswordSchema : createClientAccountSchema,
    onSuccess: onDone,
  })
  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-1 flex-col">
      <div className="grid gap-4 p-4">
        {!account && (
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
              defaultValue={defaultEmail}
              aria-invalid={!!errors.email}
            />
          </FormField>
        )}
        <FormField
          id="password"
          label={account ? "Nouveau mot de passe" : "Mot de passe provisoire"}
          required
          error={errors.password}
          hint="8 caractères minimum."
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
        submitLabel={account ? "Changer le mot de passe" : "Créer le compte"}
      />
    </form>
  )
}

/** Compte de l'application mobile : la personne qui peut déclencher une alerte. */
export function MobileAccount({ client, account, writable }) {
  return (
    <Section
      title="Compte de l'application mobile"
      description="Permet au client de déclencher une alerte. Un seul compte par client."
      actions={
        writable && (
          <>
            {account && (
              <ConfirmAction
                trigger={
                  <Button variant="outline" size="sm">
                    {account.is_active ? "Désactiver" : "Réactiver"}
                  </Button>
                }
                title={
                  account.is_active
                    ? "Désactiver ce compte ?"
                    : "Réactiver ce compte ?"
                }
                description={
                  account.is_active
                    ? "Le client ne pourra plus déclencher d'alerte depuis l'application."
                    : "Le client pourra de nouveau déclencher des alertes."
                }
                destructive={account.is_active}
                action={() =>
                  setClientAccountActive(client.id, !account.is_active)
                }
              />
            )}
            <FormSheet
              title={account ? "Changer le mot de passe" : "Créer le compte"}
              description={account?.email ?? client.name}
              trigger={
                <Button variant="outline" size="sm">
                  {account ? <KeyRound /> : <Plus />}
                  {account ? "Mot de passe" : "Créer le compte"}
                </Button>
              }
            >
              {(close) => (
                <AccountForm
                  clientId={client.id}
                  account={account}
                  defaultEmail={client.email ?? ""}
                  onDone={close}
                />
              )}
            </FormSheet>
          </>
        )
      }
      flush
    >
      {account ? (
        <div className="flex flex-wrap items-center gap-2 px-4 py-3 text-sm">
          <span className="min-w-0 break-words">{account.email}</span>
          <StatusBadge status={account.is_active ? "actif" : "desactive"} />
        </div>
      ) : (
        <SectionEmpty>
          Ce client ne peut pas encore déclencher d&apos;alerte.
        </SectionEmpty>
      )}
    </Section>
  )
}
