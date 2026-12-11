import { requireModule } from "@/lib/auth"
import { pdfResponse, renderLetterPdf } from "@/lib/pdf/render"

export async function GET(request, { params }) {
  await requireModule("/courriers")
  const { id } = await params
  const pdf = await renderLetterPdf(id)
  if (!pdf) return new Response("Courrier introuvable.", { status: 404 })
  // ?apercu=1 : affichage dans le navigateur au lieu du téléchargement.
  const inline = new URL(request.url).searchParams.has("apercu")
  return pdfResponse(pdf, { inline })
}
