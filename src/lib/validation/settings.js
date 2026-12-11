import { z } from "zod"

import {
  optionalEmail,
  optionalPhone,
  optionalText,
  requiredText,
} from "./common"

export const settingsSchema = z.object({
  name: requiredText("Nom de l'entreprise", 200),
  address: optionalText(500),
  phone: optionalPhone,
  email: optionalEmail,
  city: optionalText(100),
  region: optionalText(100),
  country: requiredText("Pays", 100),
})
