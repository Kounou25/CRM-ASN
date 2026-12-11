"use client"

import { FormSheet } from "@/components/shared/form-sheet"
import { EmployeeForm } from "./employee-form"

/** Bouton qui ouvre le formulaire employé (création ou modification). */
export function FormSheetTrigger({ employee, label, icon, variant }) {
  return (
    <FormSheet
      wide
      title={employee ? "Modifier l'employé" : "Nouvel employé"}
      description="Les champs marqués d'un astérisque sont obligatoires."
      triggerLabel={label}
      triggerIcon={icon}
      triggerVariant={variant}
    >
      {(close) => <EmployeeForm employee={employee} onDone={close} />}
    </FormSheet>
  )
}
