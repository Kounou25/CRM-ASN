import { z } from "zod"

import {
  optionalText,
  optionalUuid,
  requiredDate,
  requiredText,
} from "./common"

export const letterSchema = z.object({
  client_id: optionalUuid,
  recipient_name: requiredText("Destinataire", 200),
  recipient_contact: optionalText(200),
  recipient_address: optionalText(500),
  letter_date: requiredDate("Date du courrier"),
  place: optionalText(100),
  subject: requiredText("Objet", 300),
  salutation: optionalText(200),
  body: requiredText("Texte du courrier", 20000),
  closing: optionalText(1000),
  signatory_name: optionalText(200),
  signatory_title: optionalText(200),
})
