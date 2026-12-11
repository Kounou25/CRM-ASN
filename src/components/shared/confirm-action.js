"use client"

import { useState, useTransition } from "react"
import { LoaderCircle } from "lucide-react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

/**
 * Action sensible confirmée par une boîte de dialogue
 * (désactivation, archivage, suppression…).
 */
export function ConfirmAction({
  trigger,
  title,
  description,
  confirmLabel = "Confirmer",
  destructive,
  action,
  onDone,
}) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  function confirm(event) {
    event.preventDefault()
    startTransition(async () => {
      const result = await action()
      if (result?.ok) {
        toast.success(result.message)
        setOpen(false)
        onDone?.(result)
      } else {
        toast.error(result?.message ?? "L'opération a échoué.")
      }
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && (
            <AlertDialogDescription>{description}</AlertDialogDescription>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Annuler</AlertDialogCancel>
          <AlertDialogAction
            onClick={confirm}
            disabled={isPending}
            variant={destructive ? "destructive" : "default"}
          >
            {isPending && <LoaderCircle className="animate-spin" aria-hidden />}
            {isPending ? "En cours..." : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
