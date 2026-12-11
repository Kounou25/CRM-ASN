"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"

/**
 * Panneau latéral contenant un formulaire de création ou de modification.
 * `children` est une fonction qui reçoit `close` à appeler après succès.
 */
export function FormSheet({
  title,
  description,
  trigger,
  triggerLabel,
  triggerIcon,
  triggerVariant = "default",
  wide,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  children,
}) {
  const [innerOpen, setInnerOpen] = useState(defaultOpen)
  const open = controlledOpen ?? innerOpen
  const setOpen = onOpenChange ?? setInnerOpen

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {trigger !== null && (
        <SheetTrigger asChild>
          {trigger ?? (
            <Button variant={triggerVariant}>
              {triggerIcon}
              {triggerLabel}
            </Button>
          )}
        </SheetTrigger>
      )}
      <SheetContent
        className={
          wide
            ? "w-full gap-0 overflow-y-auto sm:max-w-2xl"
            : "w-full gap-0 overflow-y-auto sm:max-w-lg"
        }
      >
        <SheetHeader className="border-b">
          <SheetTitle>{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        {open && children(() => setOpen(false))}
      </SheetContent>
    </Sheet>
  )
}

/** Pied de formulaire : boutons Annuler et Enregistrer. */
export function FormActions({
  isPending,
  onCancel,
  submitLabel = "Enregistrer",
}) {
  return (
    <div className="sticky bottom-0 mt-auto flex justify-end gap-2 border-t bg-background p-4">
      {onCancel && (
        <Button type="button" variant="outline" onClick={onCancel}>
          Annuler
        </Button>
      )}
      <Button type="submit" loading={isPending}>
        {isPending ? "Enregistrement..." : submitLabel}
      </Button>
    </div>
  )
}
