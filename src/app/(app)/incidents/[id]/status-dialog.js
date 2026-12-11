"use client"

import { useState } from "react"
import { ArrowRightLeft } from "lucide-react"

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
import { INCIDENT_STATUSES, INCIDENT_TRANSITIONS } from "@/config/labels"
import { statusChangeSchema } from "@/lib/validation/incidents"
import { changeIncidentStatus } from "../actions"

export function StatusDialog({ incident }) {
  const [open, setOpen] = useState(false)
  const options = INCIDENT_TRANSITIONS[incident.status].map((value) => ({
    value,
    label: INCIDENT_STATUSES[value],
  }))
  const { errors, isPending, onSubmit } = useEntityForm({
    action: changeIncidentStatus.bind(null, incident.id),
    schema: statusChangeSchema,
    onSuccess: () => setOpen(false),
  })
  if (options.length === 0) return null

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <ArrowRightLeft />
          Changer le statut
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Changer le statut</DialogTitle>
          <DialogDescription>
            Statut actuel : {INCIDENT_STATUSES[incident.status]}. Un incident
            clôturé ne peut plus être modifié.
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
              defaultValue={options[0].value}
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
