"use client"

import { useRef, useState, useTransition } from "react"
import { CircleCheck, CircleX, PlugZap } from "lucide-react"
import { toast } from "sonner"

import { FormField } from "@/components/shared/form-field"
import { useEntityForm } from "@/components/shared/use-entity-form"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { mailSettingsSchema } from "@/lib/validation/mail"
import { saveMailSettings, testMailSettings } from "./actions"

function CheckboxField({ id, label, defaultChecked, hint }) {
  return (
    <div className="flex items-start gap-2">
      <Checkbox id={id} name={id} defaultChecked={defaultChecked} />
      <div className="grid gap-0.5">
        <Label htmlFor={id} className="font-normal">
          {label}
        </Label>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
    </div>
  )
}

function TestResult({ label, result }) {
  if (!result) return null
  return (
    <li className="flex items-start gap-2 text-sm">
      {result.ok ? (
        <CircleCheck className="mt-0.5 size-4 shrink-0 text-success-text" />
      ) : (
        <CircleX className="mt-0.5 size-4 shrink-0 text-destructive-text" />
      )}
      <span>
        <span className="font-medium">{label} : </span>
        {result.ok ? "connexion réussie." : result.message}
      </span>
    </li>
  )
}

export function MailSettingsForm({ settings, updatedAt }) {
  const formRef = useRef(null)
  const [testing, startTest] = useTransition()
  const [results, setResults] = useState(null)
  const [testErrors, setTestErrors] = useState({})

  const {
    errors: saveErrors,
    isPending,
    onSubmit,
  } = useEntityForm({
    action: saveMailSettings,
    schema: mailSettingsSchema,
    onSuccess: () => {
      // Le mot de passe saisi est enregistré : on vide le champ.
      const field = formRef.current?.elements.namedItem("password")
      if (field) field.value = ""
    },
  })
  const errors = { ...testErrors, ...saveErrors }

  function test() {
    const formData = new FormData(formRef.current)
    setResults(null)
    startTest(async () => {
      const result = await testMailSettings(formData)
      setTestErrors(result.errors ?? {})
      setResults(result.results ?? null)
      if (result.ok) toast.success(result.message)
      else toast.error(result.message)
    })
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={onSubmit}
      className="flex flex-col gap-4"
    >
      <section className="rounded-lg border bg-card">
        <div className="border-b px-4 py-3">
          <h2 className="text-sm font-semibold">Compte</h2>
        </div>
        <div className="grid gap-4 p-4 sm:grid-cols-2">
          <FormField
            id="username"
            label="Identifiant (adresse mail)"
            required
            error={errors.username}
          >
            <Input
              id="username"
              name="username"
              autoComplete="off"
              defaultValue={settings.username}
              placeholder="contact@exemple.com"
              aria-invalid={!!errors.username}
            />
          </FormField>
          <FormField
            id="password"
            label="Mot de passe"
            required={!settings.hasPassword}
            error={errors.password}
            hint={
              settings.hasPassword
                ? "Enregistré et chiffré. Laissez vide pour le conserver."
                : undefined
            }
          >
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder={settings.hasPassword ? "••••••••" : ""}
              aria-invalid={!!errors.password}
            />
          </FormField>
          <FormField
            id="from_name"
            label="Nom de l'expéditeur"
            error={errors.from_name}
          >
            <Input
              id="from_name"
              name="from_name"
              defaultValue={settings.from_name}
              placeholder="Africa Security"
            />
          </FormField>
          <FormField
            id="from_address"
            label="Adresse d'envoi"
            error={errors.from_address}
            hint="Facultatif : seulement si elle diffère de l'identifiant."
          >
            <Input
              id="from_address"
              name="from_address"
              defaultValue={settings.from_address}
              aria-invalid={!!errors.from_address}
            />
          </FormField>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border bg-card">
          <div className="border-b px-4 py-3">
            <h2 className="text-sm font-semibold">Réception (IMAP)</h2>
          </div>
          <div className="grid gap-4 p-4 sm:grid-cols-[minmax(0,1fr)_7rem]">
            <FormField
              id="imap_host"
              label="Serveur"
              required
              error={errors.imap_host}
            >
              <Input
                id="imap_host"
                name="imap_host"
                defaultValue={settings.imap_host}
                placeholder="mail.exemple.com"
                aria-invalid={!!errors.imap_host}
              />
            </FormField>
            <FormField
              id="imap_port"
              label="Port"
              required
              error={errors.imap_port}
            >
              <Input
                id="imap_port"
                name="imap_port"
                type="number"
                inputMode="numeric"
                defaultValue={settings.imap_port}
                aria-invalid={!!errors.imap_port}
              />
            </FormField>
            <div className="sm:col-span-2">
              <CheckboxField
                id="imap_secure"
                label="Connexion chiffrée SSL/TLS"
                hint="Habituellement avec le port 993."
                defaultChecked={settings.imap_secure}
              />
            </div>
          </div>
        </section>

        <section className="rounded-lg border bg-card">
          <div className="border-b px-4 py-3">
            <h2 className="text-sm font-semibold">Envoi (SMTP)</h2>
          </div>
          <div className="grid gap-4 p-4 sm:grid-cols-[minmax(0,1fr)_7rem]">
            <FormField
              id="smtp_host"
              label="Serveur"
              required
              error={errors.smtp_host}
            >
              <Input
                id="smtp_host"
                name="smtp_host"
                defaultValue={settings.smtp_host}
                placeholder="mail.exemple.com"
                aria-invalid={!!errors.smtp_host}
              />
            </FormField>
            <FormField
              id="smtp_port"
              label="Port"
              required
              error={errors.smtp_port}
            >
              <Input
                id="smtp_port"
                name="smtp_port"
                type="number"
                inputMode="numeric"
                defaultValue={settings.smtp_port}
                aria-invalid={!!errors.smtp_port}
              />
            </FormField>
            <div className="sm:col-span-2">
              <CheckboxField
                id="smtp_secure"
                label="Connexion chiffrée SSL/TLS"
                hint="Cochée avec le port 465. Décochée avec le port 587 (STARTTLS)."
                defaultChecked={settings.smtp_secure}
              />
            </div>
          </div>
        </section>
      </div>

      <section className="rounded-lg border bg-card p-4">
        <CheckboxField
          id="save_sent"
          label="Ranger une copie des messages envoyés dans « Envoyés »"
          hint="Décochez si votre hébergeur le fait déjà (Gmail, par exemple), pour éviter les doublons."
          defaultChecked={settings.save_sent}
        />
      </section>

      {results && (
        <ul className="flex flex-col gap-1.5 rounded-lg border bg-card p-4">
          <TestResult label="Réception (IMAP)" result={results.imap} />
          <TestResult label="Envoi (SMTP)" result={results.smtp} />
        </ul>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          {updatedAt ? `Dernière modification : ${updatedAt}` : ""}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={test}
            loading={testing}
            disabled={isPending}
          >
            <PlugZap />
            {testing ? "Test en cours..." : "Tester la connexion"}
          </Button>
          <Button type="submit" loading={isPending} disabled={testing}>
            {isPending ? "Enregistrement..." : "Enregistrer"}
          </Button>
        </div>
      </div>
    </form>
  )
}
