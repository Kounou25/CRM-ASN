"use client"

import { useState } from "react"

import { FormField } from "@/components/shared/form-field"
import { SelectField } from "@/components/shared/select-field"
import { useEntityForm } from "@/components/shared/use-entity-form"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { ALERT_STATUSES, ALERT_TRANSITIONS } from "@/config/labels"
import { alertStatusSchema } from "@/lib/validation/alerts"
import { changeAlertStatus } from "./actions"

/** Clôture (ou réouverture) d'une alerte avec un commentaire historisé. */
export function AlertStatusDialog({ alert, size, onDone }) {
  const [open, setOpen] = useState(false)
  const options = ALERT_TRANSITIONS[alert.status].map((value) => ({
    value,
    label: ALERT_STATUSES[value],
  }))
  const { errors, isPending, onSubmit } = useEntityForm({
    action: changeAlertStatus.bind(null, alert.id),
    schema: alertStatusSchema,
    onSuccess: () => {
      setOpen(false)
      onDone?.()
    },
  })

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size={size}>
          Changer le statut
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Changer le statut</DialogTitle>
          <DialogDescription>
            {alert.reference}, {alert.client.name}. Statut actuel :{" "}
            {ALERT_STATUSES[alert.status]}.
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={onSubmit} className="grid gap-4">
          <FormField
            id="status"
            label="Nouveau statut"
            required
            error={errors.status}
          >
            <SelectField
              id="status"
              name="status"
              options={options}
              defaultValue={
                options.some((o) => o.value === "resolue")
                  ? "resolue"
                  : options[0].value
              }
            />
          </FormField>
          <FormField id="comment" label="Commentaire" error={errors.comment}>
            <Textarea
              id="comment"
              name="comment"
              rows={3}
              placeholder="Ce qui a été fait, décidé ou constaté"
            />
          </FormField>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Annuler
            </Button>
            <Button type="submit" loading={isPending}>
              {isPending ? "Enregistrement..." : "Valider"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
