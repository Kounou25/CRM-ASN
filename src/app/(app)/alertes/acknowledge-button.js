"use client"

import { useTransition } from "react"
import { ShieldCheck } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { changeAlertStatus } from "./actions"

/** Prise en charge en un clic : l'action la plus urgente n'ouvre aucun formulaire. */
export function AcknowledgeButton({ alert, size, onDone }) {
  const [isPending, startTransition] = useTransition()

  function acknowledge() {
    startTransition(async () => {
      const formData = new FormData()
      formData.set("status", "prise_en_charge")
      const result = await changeAlertStatus(alert.id, formData)
      if (result?.ok) toast.success(`${alert.reference} prise en charge.`)
      else toast.error(result?.message ?? "L'opération a échoué.")
      onDone?.()
    })
  }

  return (
    <Button size={size} loading={isPending} onClick={acknowledge}>
      <ShieldCheck />
      Prendre en charge
    </Button>
  )
}
