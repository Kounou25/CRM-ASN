"use client"

import { useState } from "react"
import { useRouter } from "@/components/layout/navigation-progress"
import { Plus, Trash2 } from "lucide-react"

import { DatePicker } from "@/components/shared/date-picker"
import { FormField } from "@/components/shared/form-field"
import { SelectField } from "@/components/shared/select-field"
import { useEntityForm } from "@/components/shared/use-entity-form"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { VAT_RATE } from "@/config/labels"
import { formatAmount, formatNumber } from "@/lib/format"
import { lineTotal, quoteSchema } from "@/lib/validation/quotes"
import { createQuote, updateQuote } from "./actions"

const EMPTY_LINE = { description: "", quantity: "1", unit: "", unit_price: "" }

function addDays(isoDate, days) {
  if (!isoDate) return ""
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function clientFields(source) {
  return {
    client_name: source?.label ?? source?.client_name ?? "",
    client_contact: source?.contact ?? source?.client_contact ?? "",
    client_phone: source?.phone ?? source?.client_phone ?? "",
    client_email: source?.email ?? source?.client_email ?? "",
    client_address: source?.address ?? source?.client_address ?? "",
  }
}

export function QuoteForm({ quote, clients, today, defaultClientId }) {
  const router = useRouter()
  const isEdit = Boolean(quote)

  const initialClient = clients.find((c) => c.value === defaultClientId)
  const [clientId, setClientId] = useState(
    quote?.client_id ?? initialClient?.value ?? "none",
  )
  const [client, setClient] = useState(
    clientFields(quote ?? initialClient ?? null),
  )
  const [issueDate, setIssueDate] = useState(quote?.issue_date ?? today)
  const [vat, setVat] = useState(quote?.vat_enabled ?? false)
  const [vatRate, setVatRate] = useState(String(quote?.vat_rate ?? VAT_RATE))
  const [lines, setLines] = useState(() =>
    (quote?.lines?.length ? quote.lines : [EMPTY_LINE]).map((l, index) => ({
      key: `initial-${index}`,
      description: l.description,
      quantity: String(l.quantity),
      unit: l.unit ?? "",
      unit_price: l.unit_price === "" ? "" : String(l.unit_price),
    })),
  )

  const { errors, isPending, onSubmit } = useEntityForm({
    action: isEdit ? updateQuote.bind(null, quote.id) : createQuote,
    schema: quoteSchema,
    onSuccess: (result) => router.push(`/devis/${result.id}`),
  })

  const subtotal = lines.reduce((sum, l) => sum + lineTotal(l), 0)
  const rate = Number(vatRate) || 0
  const vatAmount = vat ? Math.round((subtotal * rate) / 100) : 0

  function chooseClient(value) {
    setClientId(value)
    const chosen = clients.find((c) => c.value === value)
    // Saisie libre : on garde ce qui a déjà été tapé.
    if (chosen) setClient(clientFields(chosen))
  }

  function updateClient(field, value) {
    setClient((current) => ({ ...current, [field]: value }))
  }

  function updateLine(key, changes) {
    setLines((list) =>
      list.map((l) => (l.key === key ? { ...l, ...changes } : l)),
    )
  }

  const payload = JSON.stringify(
    lines.map((line) => ({
      description: line.description.trim(),
      quantity: line.quantity,
      unit: line.unit.trim(),
      unit_price: line.unit_price,
    })),
  )

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <input type="hidden" name="lines" value={payload} />

      <section className="rounded-lg border bg-card">
        <div className="border-b px-4 py-3">
          <h2 className="text-sm font-semibold">Client</h2>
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
            id="client_name"
            label="Nom ou raison sociale"
            required
            error={errors.client_name}
          >
            <Input
              id="client_name"
              name="client_name"
              value={client.client_name}
              onChange={(e) => updateClient("client_name", e.target.value)}
              aria-invalid={!!errors.client_name}
            />
          </FormField>
          <FormField
            id="client_contact"
            label="À l'attention de"
            error={errors.client_contact}
          >
            <Input
              id="client_contact"
              name="client_contact"
              value={client.client_contact}
              onChange={(e) => updateClient("client_contact", e.target.value)}
            />
          </FormField>
          <FormField
            id="client_phone"
            label="Téléphone"
            error={errors.client_phone}
          >
            <Input
              id="client_phone"
              name="client_phone"
              type="tel"
              value={client.client_phone}
              onChange={(e) => updateClient("client_phone", e.target.value)}
              aria-invalid={!!errors.client_phone}
            />
          </FormField>
          <FormField
            id="client_email"
            label="Email"
            error={errors.client_email}
          >
            <Input
              id="client_email"
              name="client_email"
              type="email"
              value={client.client_email}
              onChange={(e) => updateClient("client_email", e.target.value)}
              aria-invalid={!!errors.client_email}
            />
          </FormField>
          <FormField
            id="client_address"
            label="Adresse"
            error={errors.client_address}
            className="sm:col-span-2"
          >
            <Textarea
              id="client_address"
              name="client_address"
              rows={2}
              value={client.client_address}
              onChange={(e) => updateClient("client_address", e.target.value)}
            />
          </FormField>
        </div>
      </section>

      <section className="grid gap-4 rounded-lg border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <FormField
          id="title"
          label="Objet du devis"
          required
          error={errors.title}
          className="sm:col-span-2"
        >
          <Input
            id="title"
            name="title"
            defaultValue={quote?.title}
            placeholder="Ex. : Sécurisation d'un événement"
            aria-invalid={!!errors.title}
          />
        </FormField>
        <FormField
          id="issue_date"
          label="Date du devis"
          required
          error={errors.issue_date}
        >
          <DatePicker
            id="issue_date"
            name="issue_date"
            defaultValue={issueDate}
            onChange={setIssueDate}
            invalid={!!errors.issue_date}
          />
        </FormField>
        <FormField
          id="valid_until"
          label="Valable jusqu'au"
          required
          error={errors.valid_until}
        >
          <DatePicker
            key={isEdit ? "edit" : issueDate}
            id="valid_until"
            name="valid_until"
            defaultValue={quote?.valid_until ?? addDays(issueDate, 30)}
            invalid={!!errors.valid_until}
          />
        </FormField>
        <FormField
          id="intro"
          label="Texte d'introduction"
          error={errors.intro}
          hint="Facultatif. Affiché sur le PDF avant le détail des prestations."
          className="sm:col-span-2 lg:col-span-4"
        >
          <Textarea
            id="intro"
            name="intro"
            rows={3}
            defaultValue={quote?.intro ?? ""}
            placeholder="Ex. : Suite à notre échange, nous avons le plaisir de vous proposer…"
          />
        </FormField>
      </section>

      <section className="rounded-lg border bg-card">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold">Lignes du devis</h2>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setLines((list) => [
                ...list,
                { ...EMPTY_LINE, key: crypto.randomUUID() },
              ])
            }
          >
            <Plus />
            Ajouter une ligne
          </Button>
        </div>

        <div className="hidden grid-cols-12 gap-2 border-b px-4 py-2 text-xs font-medium text-muted-foreground lg:grid">
          <span className="col-span-5">Désignation</span>
          <span className="col-span-1">Quantité</span>
          <span className="col-span-2">Unité</span>
          <span className="col-span-2">Prix unitaire</span>
          <span className="col-span-2 text-right">Total</span>
        </div>
        <ul className="divide-y">
          {lines.map((line, index) => (
            <li
              key={line.key}
              className="grid grid-cols-3 items-start gap-2 px-4 py-3 lg:grid-cols-12"
            >
              <Textarea
                value={line.description}
                onChange={(e) =>
                  updateLine(line.key, { description: e.target.value })
                }
                rows={1}
                placeholder="Ex. : Agents de sécurité de jour, 12 h/jour"
                aria-label={`Désignation de la ligne ${index + 1}`}
                className="col-span-3 min-h-9 lg:col-span-5"
              />
              <Input
                type="number"
                min={0.01}
                step="any"
                inputMode="decimal"
                value={line.quantity}
                onChange={(e) =>
                  updateLine(line.key, { quantity: e.target.value })
                }
                aria-label={`Quantité, ligne ${index + 1}`}
                className="lg:col-span-1"
              />
              <Input
                value={line.unit}
                maxLength={40}
                onChange={(e) => updateLine(line.key, { unit: e.target.value })}
                placeholder="Ex. : agent/mois"
                aria-label={`Unité, ligne ${index + 1}`}
                className="lg:col-span-2"
              />
              <Input
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                value={line.unit_price}
                onChange={(e) =>
                  updateLine(line.key, { unit_price: e.target.value })
                }
                placeholder="FCFA"
                aria-label={`Prix unitaire, ligne ${index + 1}`}
                className="lg:col-span-2"
              />
              <div className="col-span-3 flex items-center justify-end gap-1 lg:col-span-2 lg:h-9">
                <span className="text-sm font-medium" data-numeric>
                  {formatAmount(lineTotal(line))}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Retirer la ligne ${index + 1}`}
                  disabled={lines.length === 1}
                  onClick={() =>
                    setLines((list) => list.filter((l) => l.key !== line.key))
                  }
                >
                  <Trash2 />
                </Button>
              </div>
            </li>
          ))}
        </ul>
        {errors.lines && (
          <p className="border-t px-4 py-2 text-xs text-destructive-text">
            {errors.lines}
          </p>
        )}

        <div className="flex flex-col gap-3 border-t p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Checkbox
              id="vat_enabled"
              name="vat_enabled"
              checked={vat}
              onCheckedChange={(checked) => setVat(checked === true)}
            />
            <Label htmlFor="vat_enabled" className="font-normal">
              Appliquer la TVA
            </Label>
            <Input
              name="vat_rate"
              type="number"
              min={0}
              max={100}
              step="any"
              value={vatRate}
              onChange={(e) => setVatRate(e.target.value)}
              aria-label="Taux de TVA en pourcentage"
              aria-invalid={!!errors.vat_rate}
              className="h-8 w-20"
            />
            <span className="text-sm text-muted-foreground">%</span>
            {errors.vat_rate && (
              <p className="w-full text-xs text-destructive-text">
                {errors.vat_rate}
              </p>
            )}
          </div>
          <dl className="grid w-full max-w-xs grid-cols-2 gap-y-1 text-sm sm:ml-auto">
            <dt className="text-muted-foreground">Total HT</dt>
            <dd className="text-right" data-numeric>
              {formatAmount(subtotal)}
            </dd>
            {vat && (
              <>
                <dt className="text-muted-foreground">
                  TVA {formatNumber(rate)} %
                </dt>
                <dd className="text-right" data-numeric>
                  {formatAmount(vatAmount)}
                </dd>
              </>
            )}
            <dt className="font-semibold">{vat ? "Total TTC" : "Total"}</dt>
            <dd className="text-right font-semibold" data-numeric>
              {formatAmount(subtotal + vatAmount)}
            </dd>
          </dl>
        </div>
      </section>

      <section className="grid gap-4 rounded-lg border bg-card p-4 sm:grid-cols-2">
        <FormField
          id="terms"
          label="Conditions et mentions"
          error={errors.terms}
          hint="Modalités de paiement, durée d'engagement… Affichées sur le PDF."
        >
          <Textarea
            id="terms"
            name="terms"
            rows={4}
            defaultValue={quote?.terms ?? ""}
          />
        </FormField>
        <FormField
          id="notes"
          label="Notes internes"
          error={errors.notes}
          hint="Non affichées sur le PDF."
        >
          <Textarea
            id="notes"
            name="notes"
            rows={4}
            defaultValue={quote?.notes ?? ""}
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
        <Button type="submit" loading={isPending}>
          {isPending
            ? "Enregistrement..."
            : isEdit
              ? "Enregistrer"
              : "Créer le devis"}
        </Button>
      </div>
    </form>
  )
}
