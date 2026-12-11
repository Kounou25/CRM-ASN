import { requireModule } from "@/lib/auth"
import { getAttachment, MailError } from "@/lib/mail/imap"

/** Téléchargement d'une pièce jointe (administrateur uniquement). */
export async function GET(request) {
  await requireModule("/mails")
  const params = new URL(request.url).searchParams
  const folder = params.get("dossier") || "INBOX"
  const uid = Number.parseInt(params.get("uid") ?? "", 10)
  const part = params.get("partie") ?? ""
  if (!(uid > 0) || !/^\d{1,4}(\.\d{1,4}){0,20}$/.test(part))
    return new Response("Pièce jointe introuvable.", { status: 404 })

  try {
    const att = await getAttachment(folder, uid, part)
    if (!att) return new Response("Pièce jointe introuvable.", { status: 404 })
    const name = att.filename.replace(/["\r\n]/g, "")
    return new Response(new Uint8Array(att.content), {
      headers: {
        // Toujours en téléchargement : jamais exécuté dans l'application.
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${name.replace(/[^\x20-\x7e]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(name)}`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    })
  } catch (error) {
    if (!(error instanceof MailError)) console.error(error)
    return new Response("La pièce jointe n'a pas pu être récupérée.", {
      status: 502,
    })
  }
}
