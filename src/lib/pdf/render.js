import "server-only"

import { readFile } from "node:fs/promises"
import path from "node:path"

import { renderToBuffer } from "@react-pdf/renderer"

import { getLetter } from "@/lib/data/letters"
import { getQuote } from "@/lib/data/quotes"
import { getCompanySettings } from "@/lib/data/settings"
import { LetterDocument } from "./letter-document"
import { QUOTE_TEMPLATES, QuoteDocument } from "./quote-document"

/**
 * Génération des PDF (devis et courriers), partagée par les routes de
 * téléchargement et la messagerie (pièces jointes).
 * Les données sont lues avec la session de l'utilisateur : le RLS s'applique.
 */

// Le moteur PDF n'accepte que les images PNG et JPEG.
const PDF_IMAGE = /\.(png|jpe?g)$/i

function brandLogo() {
  return readFile(path.join(process.cwd(), "public", "brand", "logo.png"))
}

/** Logo de l'entreprise (Paramètres) s'il est en PNG ou JPEG, sinon logo Africa Security. */
async function companyLogo(company) {
  if (company?.logoUrl && PDF_IMAGE.test(company.logo_path ?? "")) {
    try {
      const response = await fetch(company.logoUrl)
      if (response.ok) return Buffer.from(await response.arrayBuffer())
    } catch (error) {
      console.error(error)
    }
  }
  return brandLogo()
}

/** Morceau de nom de fichier : sans accents ni caractères spéciaux. */
function filePart(value, max = 40) {
  const text = String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  if (text.length <= max) return text
  // Coupé entre deux mots plutôt qu'au milieu d'un mot.
  const cut = text.slice(0, max + 1)
  const end = cut.lastIndexOf("-")
  return (end > max / 2 ? cut.slice(0, end) : text.slice(0, max)).replace(
    /-+$/,
    "",
  )
}

/** Nom de fichier explicite : « Devis_DEV-2026-0012_Client_Objet.pdf ». */
export function pdfFilename(...parts) {
  return `${parts
    .map((part) => filePart(part))
    .filter(Boolean)
    .join("_")}.pdf`
}

/** PDF d'un devis, ou null s'il est introuvable. */
export async function renderQuotePdf(id, requestedTemplate) {
  const template = QUOTE_TEMPLATES.includes(requestedTemplate)
    ? requestedTemplate
    : "classique"
  const quote = await getQuote(id)
  if (!quote) return null

  const company = await getCompanySettings()
  const [logo, watermark] = await Promise.all([
    companyLogo(company),
    brandLogo(),
  ])
  const buffer = await renderToBuffer(
    <QuoteDocument
      template={template}
      quote={quote}
      company={company}
      logo={logo}
      // Le modèle « bandeau » pose le logo sur une pastille blanche.
      logoOnLight={template === "bandeau"}
      watermark={watermark}
    />,
  )
  return {
    buffer,
    filename: pdfFilename(
      "Devis",
      quote.reference,
      quote.client?.name,
      quote.title,
    ),
    record: quote,
  }
}

/** PDF d'un courrier, ou null s'il est introuvable. */
export async function renderLetterPdf(id) {
  const letter = await getLetter(id)
  if (!letter) return null

  const company = await getCompanySettings()
  const [logo, watermark] = await Promise.all([
    companyLogo(company),
    brandLogo(),
  ])
  const buffer = await renderToBuffer(
    <LetterDocument
      letter={letter}
      company={company}
      logo={logo}
      watermark={watermark}
    />,
  )
  return {
    buffer,
    filename: pdfFilename(
      "Courrier",
      letter.recipient_name,
      letter.subject,
      letter.letter_date,
    ),
    record: letter,
  }
}

/** Réponse HTTP d'un PDF, téléchargé ou affiché dans le navigateur. */
export function pdfResponse({ buffer, filename }, { inline = false } = {}) {
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  })
}
