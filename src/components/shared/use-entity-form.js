"use client"

import { useState, useTransition } from "react"
import { toast } from "sonner"

import { fieldErrors, formValues } from "@/lib/validation/common"

/**
 * Soumission d'un formulaire vers une Server Action :
 * validation Zod côté client (même schéma que le serveur), état d'envoi,
 * erreurs par champ et notifications.
 */
export function useEntityForm({ action, schema, onSuccess }) {
  const [errors, setErrors] = useState({})
  const [isPending, startTransition] = useTransition()

  function onSubmit(event) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)

    if (schema) {
      const parsed = schema.safeParse(formValues(formData))
      if (!parsed.success) {
        setErrors(fieldErrors(parsed.error))
        return
      }
    }

    startTransition(async () => {
      const result = await action(formData)
      if (result?.ok) {
        setErrors({})
        if (result.message) toast.success(result.message)
        onSuccess?.(result)
      } else {
        setErrors(result?.errors ?? {})
        toast.error(result?.message ?? "L'opération a échoué.")
      }
    })
  }

  return { errors, isPending, onSubmit }
}
