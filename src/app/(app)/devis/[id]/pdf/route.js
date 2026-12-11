import { requireModule } from "@/lib/auth"
import { pdfResponse, renderQuotePdf } from "@/lib/pdf/render"

export async function GET(request, { params }) {
  await requireModule("/devis")
  const { id } = await params
  const template = new URL(request.url).searchParams.get("modele")
  const pdf = await renderQuotePdf(id, template)
  if (!pdf) return new Response("Devis introuvable.", { status: 404 })
  return pdfResponse(pdf)
}
