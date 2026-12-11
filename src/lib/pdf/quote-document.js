import "server-only"

import { BannerQuoteDocument } from "./quote-banner"
import { ClassicQuoteDocument } from "./quote-classic"

/** Modèles de présentation du devis PDF. */
export const QUOTE_TEMPLATES = ["classique", "bandeau"]

export function QuoteDocument({ template, ...props }) {
  return template === "bandeau" ? (
    <BannerQuoteDocument {...props} />
  ) : (
    <ClassicQuoteDocument {...props} />
  )
}
