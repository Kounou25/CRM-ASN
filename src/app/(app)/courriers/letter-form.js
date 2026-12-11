"use client"

import { useRef, useState } from "react"
import { useRouter } from "@/components/layout/navigation-progress"

import { DatePicker } from "@/components/shared/date-picker"
import { FormField } from "@/components/shared/form-field"
import { SelectField } from "@/components/shared/select-field"
import { useEntityForm } from "@/components/shared/use-entity-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { DEFAULT_SALUTATION } from "@/config/letters"
import { letterSchema } from "@/lib/validation/letters"
import { createLetter, updateLetter } from "./actions"
import { AiDraftDialog } from "./ai-draft-dialog"
import { FormattedTextarea } from "./formatted-textarea"

function recipientFields(source) {
  return {
    recipient_name: source?.label ?? source?.recipient_name ?? "",
    recipient_contact: source?.contact ?? source?.recipient_contact ?? "",
    recipient_address: source?.address ?? source?.recipient_address ?? "",
  }
}

export function LetterForm({ letter, clients, defaults, defaultClientId }) {
  const router = useRouter()
  const isEdit = Boolean(letter)
  const formRef = useRef(null)
  const [body, setBody] = useState(letter?.body ?? defaults?.body ?? "")
  // Vrai pendant que l'IA écrit le texte du courrier.
  const [streaming, setStreaming] = useState(false)

  const initialClient = clients.find((c) => c.value === defaultClientId)
  const [clientId, setClientId] = useState(
    letter?.client_id ?? initialClient?.value ?? "none",
  )
  const [recipient, setRecipient] = useState(
    recipientFields(letter ?? initialClient ?? null),
  )

  const { errors, isPending, onSubmit } = useEntityForm({
    action: isEdit ? updateLetter.bind(null, letter.id) : createLetter,
    schema: letterSchema,
    onSuccess: (result) => router.push(`/courriers/${result.id}`),
  })

  function chooseClient(value) {
    setClientId(value)
    const chosen = clients.find((c) => c.value === value)
    // Saisie libre : on garde ce qui a déjà été tapé.
    if (chosen) setRecipient(recipientFields(chosen))
  }

  function updateRecipient(field, value) {
    setRecipient((current) => ({ ...current, [field]: value }))
  }

  const initial = letter ?? defaults

  function formContext() {
    if (!formRef.current) return {}
    const values = Object.fromEntries(new FormData(formRef.current))
    return Object.fromEntries(
      Object.entries(values).filter(([, v]) => typeof v === "string"),
    )
  }

  function applySubject(subject) {
    const subjectInput = formRef.current?.elements.namedItem("subject")
    if (subjectInput && !subjectInput.value.trim()) subjectInput.value = subject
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
          <h2 className="text-sm font-semibold">Destinataire</h2>
        </div>
        <div className="grid gap-4 p-4 sm:grid-cols-2">
          <FormField
            id="client_id"
            label="Client existant"
            error={errors.client_id}
            className="sm:col-span-2"
          >
            <SelectField
              id="client_id"
              name="client_id"
              options={clients}
              value={clientId}
              onValueChange={chooseClient}
              allowEmpty
              emptyLabel="Aucun : saisie libre"
            />
          </FormField>
          <FormField
            id="recipient_name"
            label="Destinataire"
            required
            error={errors.recipient_name}
            hint="Société, administration ou personne."
          >
            <Input
              id="recipient_name"
              name="recipient_name"
              value={recipient.recipient_name}
              onChange={(e) =>
                updateRecipient("recipient_name", e.target.value)
              }
              aria-invalid={!!errors.recipient_name}
            />
          </FormField>
          <FormField
            id="recipient_contact"
            label="À l'attention de"
            error={errors.recipient_contact}
          >
            <Input
              id="recipient_contact"
              name="recipient_contact"
              value={recipient.recipient_contact}
              onChange={(e) =>
                updateRecipient("recipient_contact", e.target.value)
              }
              placeholder="Ex. : M. le Directeur Général"
            />
          </FormField>
          <FormField
            id="recipient_address"
            label="Adresse"
            error={errors.recipient_address}
            className="sm:col-span-2"
          >
            <Textarea
              id="recipient_address"
              name="recipient_address"
              rows={2}
              value={recipient.recipient_address}
              onChange={(e) =>
                updateRecipient("recipient_address", e.target.value)
              }
            />
          </FormField>
        </div>
      </section>

      <section className="grid gap-4 rounded-lg border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <FormField
          id="subject"
          label="Objet"
          required
          error={errors.subject}
          className="sm:col-span-2"
        >
          <Input
            id="subject"
            name="subject"
            defaultValue={initial?.subject ?? ""}
            placeholder="Ex. : Proposition de partenariat"
            aria-invalid={!!errors.subject}
          />
        </FormField>
        <FormField
          id="place"
          label="Lieu"
          error={errors.place}
          hint="Affiché avant la date."
        >
          <Input
            id="place"
            name="place"
            defaultValue={initial?.place ?? ""}
            placeholder="Ex. : Niamey"
          />
        </FormField>
        <FormField
          id="letter_date"
          label="Date du courrier"
          required
          error={errors.letter_date}
        >
          <DatePicker
            id="letter_date"
            name="letter_date"
            defaultValue={initial?.letter_date}
            invalid={!!errors.letter_date}
          />
        </FormField>
      </section>

      <section className="rounded-lg border bg-card">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-2">
          <h2 className="text-sm font-semibold">Contenu</h2>
          <AiDraftDialog
            getContext={formContext}
            onSubject={applySubject}
            onBodyChange={setBody}
            onStreamingChange={setStreaming}
          />
        </div>
        <div className="flex flex-col gap-4 p-4">
          <FormField
            id="salutation"
            label="Formule d'appel"
            error={errors.salutation}
          >
            <Input
              id="salutation"
              name="salutation"
              defaultValue={initial?.salutation ?? ""}
              placeholder={DEFAULT_SALUTATION}
            />
          </FormField>
          <FormField
            id="body"
            label="Texte du courrier"
            required
            error={errors.body}
          >
            <FormattedTextarea
              id="body"
              name="body"
              rows={14}
              value={body}
              onValueChange={setBody}
              streaming={streaming}
              invalid={!!errors.body}
            />
          </FormField>
          <FormField
            id="closing"
            label="Formule de politesse"
            error={errors.closing}
          >
            <FormattedTextarea
              id="closing"
              name="closing"
              rows={2}
              defaultValue={initial?.closing ?? ""}
            />
          </FormField>
        </div>
      </section>

      <section className="grid gap-4 rounded-lg border bg-card p-4 sm:grid-cols-2">
        <FormField
          id="signatory_name"
          label="Signataire"
          error={errors.signatory_name}
        >
          <Input
            id="signatory_name"
            name="signatory_name"
            defaultValue={initial?.signatory_name ?? ""}
          />
        </FormField>
        <FormField
          id="signatory_title"
          label="Fonction du signataire"
          error={errors.signatory_title}
        >
          <Input
            id="signatory_title"
            name="signatory_title"
            defaultValue={initial?.signatory_title ?? ""}
            placeholder="Ex. : Le Directeur Général"
          />
        </FormField>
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
        <Button type="submit" loading={isPending} disabled={streaming}>
          {isPending
            ? "Enregistrement..."
            : isEdit
              ? "Enregistrer"
              : "Créer le courrier"}
        </Button>
      </div>
    </form>
  )
}
