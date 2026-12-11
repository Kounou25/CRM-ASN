"use client"

import { useState } from "react"
import { CalendarCheck, MoreHorizontal, Pencil, Trash2 } from "lucide-react"

import { ConfirmAction } from "@/components/shared/confirm-action"
import { DatePicker } from "@/components/shared/date-picker"
import { FormField } from "@/components/shared/form-field"
import { useEntityForm } from "@/components/shared/use-entity-form"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { todayLocal } from "@/lib/format"
import { assignmentCloseSchema } from "@/lib/validation/assignments"
import { closeAssignment, deleteAssignment } from "./actions"
import { AssignmentSheet } from "./assignment-form"

function CloseDialog({ assignment, open, onOpenChange }) {
  const { errors, isPending, onSubmit } = useEntityForm({
    action: closeAssignment.bind(null, assignment.id),
    schema: assignmentCloseSchema,
    onSuccess: () => onOpenChange(false),
  })
  const today = todayLocal()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Clôturer l&apos;affectation</DialogTitle>
          <DialogDescription>
            {assignment.last_name} {assignment.first_name} sur{" "}
            {assignment.site_name}. L&apos;historique est conservé.
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={onSubmit} className="grid gap-4">
          <FormField
            id="close_end_date"
            label="Dernier jour de service"
            required
            error={errors.end_date}
          >
            <DatePicker
              id="close_end_date"
              name="end_date"
              defaultValue={
                assignment.start_date > today ? assignment.start_date : today
              }
              invalid={!!errors.end_date}
            />
          </FormField>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Annuler
            </Button>
            <Button type="submit" loading={isPending}>
              {isPending ? "Clôture..." : "Clôturer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Menu d'actions d'une affectation : modifier, clôturer, supprimer. */
export function AssignmentActions({ assignment, sites, teams, employees }) {
  const [editing, setEditing] = useState(false)
  const [closing, setClosing] = useState(false)
  const isFinished = assignment.status === "terminee"

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label="Actions">
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onSelect={() => setEditing(true)}>
            <Pencil />
            Modifier
          </DropdownMenuItem>
          {!isFinished && (
            <DropdownMenuItem onSelect={() => setClosing(true)}>
              <CalendarCheck />
              Clôturer
            </DropdownMenuItem>
          )}
          {assignment.status === "programmee" && (
            <ConfirmAction
              title="Supprimer cette affectation ?"
              description="Possible uniquement tant qu'elle n'a pas commencé. Cette action est définitive."
              confirmLabel="Supprimer"
              destructive
              action={deleteAssignment.bind(null, assignment.id)}
              trigger={
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={(e) => e.preventDefault()}
                >
                  <Trash2 />
                  Supprimer
                </DropdownMenuItem>
              }
            />
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <AssignmentSheet
        assignment={assignment}
        sites={sites}
        teams={teams}
        employees={employees}
        trigger={null}
        open={editing}
        onOpenChange={setEditing}
      />
      {closing && (
        <CloseDialog
          assignment={assignment}
          open={closing}
          onOpenChange={setClosing}
        />
      )}
    </>
  )
}
