"use client"

import { useState } from "react"
import { useRouter } from "@/components/layout/navigation-progress"
import { FileText, Mail, Paperclip, Send, X } from "lucide-react"

import { FormField } from "@/components/shared/form-field"
import { SelectField } from "@/components/shared/select-field"
import { useEntityForm } from "@/components/shared/use-entity-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { mailSchema } from "@/lib/validation/mail"
import { sendMailAction } from "./actions"

function DocumentPicker({
  id,
  label,
  icon: Icon,
  options,
  selected,
  onChange,
}) {
  const available = options.filter((o) => !selected.includes(o.value))
  const chosen = selected
    .map((value) => options.find((o) => o.value === value))
    .filter(Boolean)
  return (
    <FormField id={id} label={label}>
      <div className="flex flex-col gap-2">
        <SelectField
          id={id}
          options={available}
          value="none"
          allowEmpty
          emptyLabel={
            available.length ? "Ajouter…" : "Aucun document disponible"
          }
          disabled={available.length === 0}
          onValueChange={(value) => {
            if (value && value !== "none") onChange([...selected, value])
          }}
        />
        {chosen.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {chosen.map((o) => (
              <li
                key={o.value}
                className="inline-flex max-w-full items-center gap-1.5 rounded-md border bg-muted/40 py-0.5 pr-0.5 pl-2 text-sm"
              >
                <Icon className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate">{o.label}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Retirer ${o.label}`}
                  onClick={() =>
                    onChange(selected.filter((v) => v !== o.value))
                  }
                >
                  <X />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </FormField>
  )
}

export function MailForm({ defaults, letters, quotes, from }) {
  const router = useRouter()
  const [showCc, setShowCc] = useState(Boolean(defaults.cc))
  const [letterIds, setLetterIds] = useState(defaults.letters ?? [])
  const [quoteIds, setQuoteIds] = useState(defaults.quotes ?? [])

  const { errors, isPending, onSubmit } = useEntityForm({
    action: sendMailAction,
    schema: mailSchema,
    onSuccess: () => router.push("/mails"),
  })

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <input type="hidden" name="letters" value={JSON.stringify(letterIds)} />
      <input type="hidden" name="quotes" value={JSON.stringify(quoteIds)} />
      <input
        type="hidden"
        name="in_reply_to"
        value={defaults.in_reply_to ?? ""}
      />
      <input
        type="hidden"
        name="references"
        value={defaults.references ?? ""}
      />

      <section className="flex flex-col gap-4 rounded-lg border bg-card p-4">
        <p className="text-xs text-muted-foreground">
          Envoyé depuis <span className="font-medium">{from}</span>
        </p>
        <FormField
          id="to"
          label="À"
          required
          error={errors.to}
          hint="Plusieurs adresses : séparez-les par une virgule."
        >
          <div className="flex gap-2">
            <Input
              id="to"
              name="to"
              type="text"
              inputMode="email"
              autoComplete="off"
              defaultValue={defaults.to ?? ""}
              placeholder="nom@exemple.com"
              aria-invalid={!!errors.to}
            />
            {!showCc && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowCc(true)}
              >
                Copie
              </Button>
            )}
          </div>
        </FormField>
        {showCc ? (
          <FormField id="cc" label="Copie" error={errors.cc}>
            <Input
              id="cc"
              name="cc"
              type="text"
              inputMode="email"
              autoComplete="off"
              defaultValue={defaults.cc ?? ""}
              aria-invalid={!!errors.cc}
            />
          </FormField>
        ) : (
          <input type="hidden" name="cc" value="" />
        )}
        <FormField id="subject" label="Objet" required error={errors.subject}>
          <Input
            id="subject"
            name="subject"
            defaultValue={defaults.subject ?? ""}
            aria-invalid={!!errors.subject}
          />
        </FormField>
        <FormField id="text" label="Message" required error={errors.text}>
          <Textarea
            id="text"
            name="text"
            rows={14}
            defaultValue={defaults.text ?? ""}
            aria-invalid={!!errors.text}
          />
        </FormField>
      </section>

      <section className="rounded-lg border bg-card">
        <div className="border-b px-4 py-3">
          <h2 className="text-sm font-semibold">Pièces jointes</h2>
        </div>
        <div className="grid gap-4 p-4 md:grid-cols-2">
          <DocumentPicker
            id="add-letter"
            label="Courriers"
            icon={Mail}
            options={letters}
            selected={letterIds}
            onChange={setLetterIds}
          />
          <DocumentPicker
            id="add-quote"
            label="Devis"
            icon={FileText}
            options={quotes}
            selected={quoteIds}
            onChange={setQuoteIds}
          />
          <FormField
            id="files"
            label="Fichiers de l'ordinateur"
            error={errors.files}
            hint="10 Mo maximum au total."
            className="md:col-span-2"
          >
            <div className="flex items-center gap-2">
              <Paperclip className="size-4 shrink-0 text-muted-foreground" />
              <Input id="files" name="files" type="file" multiple />
            </div>
          </FormField>
        </div>
      </section>

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={isPending}
        >
          Annuler
        </Button>
        <Button type="submit" loading={isPending}>
          <Send />
          {isPending ? "Envoi en cours..." : "Envoyer"}
        </Button>
      </div>
    </form>
  )
}
