import { z } from "zod"

import { CLIENT_TYPES } from "@/config/labels"
import {
  optionalEmail,
  optionalPhone,
  optionalText,
  requiredEnum,
  requiredText,
} from "./common"

export const clientSchema = z.object({
  client_type: requiredEnum(CLIENT_TYPES, "Sélectionnez le type de client."),
  name: requiredText("Raison sociale ou nom", 200),
  contact_name: optionalText(200),
  phone: optionalPhone,
  email: optionalEmail,
  address: optionalText(500),
  city: optionalText(100),
  region: optionalText(100),
  notes: optionalText(),
})
