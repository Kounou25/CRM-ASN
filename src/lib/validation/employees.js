import { z } from "zod"

import { GENDERS, JOB_FUNCTIONS } from "@/config/labels"
import {
  optionalDate,
  optionalPhone,
  optionalText,
  requiredDate,
  requiredEnum,
  requiredText,
} from "./common"

export const employeeSchema = z
  .object({
    matricule: requiredText("Matricule", 30),
    last_name: requiredText("Nom", 100),
    first_name: requiredText("Prénom", 100),
    gender: requiredEnum(GENDERS, "Sélectionnez le sexe."),
    birth_date: optionalDate,
    phone: optionalPhone,
    address: optionalText(500),
    job_function: requiredEnum(JOB_FUNCTIONS, "Sélectionnez la fonction."),
    hire_date: requiredDate("Date de recrutement"),
    notes: optionalText(),
  })
  .refine((v) => !v.birth_date || v.birth_date < v.hire_date, {
    path: ["birth_date"],
    message: "La date de naissance doit précéder la date de recrutement.",
  })

export const documentSchema = z.object({
  title: requiredText("Titre", 200),
  doc_type: optionalText(100),
})
