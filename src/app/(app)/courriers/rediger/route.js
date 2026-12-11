import { GeminiError } from "@/lib/ai/gemini"
import { getCurrentUser } from "@/lib/auth"
import { draftEvents, prepareDraft } from "../ai-actions"

// Laisse à Gemini le temps de répondre si l'application est hébergée.
export const maxDuration = 120

const WRITERS = ["admin", "operations"]

const json = (body, status) => Response.json(body, { status })

/**
 * Rédaction du texte d'un courrier par IA, en streaming.
 *
 * Les erreurs survenues avant le premier morceau de texte (validation,
 * Gemini surchargé après toutes les tentatives…) sont renvoyées en JSON.
 * Ensuite, la réponse est un flux NDJSON : une ligne par événement
 * { type: "subject" | "text" | "error" | "done", value?, message? }.
 */
export async function POST(request) {
  const user = await getCurrentUser()
  if (!user)
    return json(
      { ok: false, message: "Session expirée : reconnectez-vous." },
      401,
    )
  if (!WRITERS.includes(user.role))
    return json(
      { ok: false, message: "Action non autorisée pour votre rôle." },
      403,
    )

  const input = await request.json().catch(() => null)
  if (!input || typeof input !== "object")
    return json({ ok: false, message: "Demande invalide." }, 400)

  const draft = await prepareDraft(input)
  if (!draft.ok) return json(draft, 422)

  const events = draftEvents({ ...draft, signal: request.signal })

  // On attend le premier événement : les tentatives et les modèles de repli
  // se jouent ici, et un échec reste une réponse JSON classique.
  let first
  try {
    first = await events.next()
  } catch (error) {
    return json({ ok: false, message: errorMessage(error) }, 503)
  }
  if (first.done)
    return json(
      { ok: false, message: "Gemini n'a pas rédigé de texte. Réessayez." },
      502,
    )

  const encoder = new TextEncoder()
  const line = (event) => encoder.encode(`${JSON.stringify(event)}\n`)

  const stream = new ReadableStream({
    async start(controller) {
      try {
        controller.enqueue(line(first.value))
        for await (const event of events) controller.enqueue(line(event))
        controller.enqueue(line({ type: "done" }))
      } catch (error) {
        controller.enqueue(
          line({ type: "error", message: errorMessage(error) }),
        )
      } finally {
        controller.close()
      }
    },
    async cancel() {
      // Le navigateur a arrêté la lecture (bouton « Arrêter », page quittée).
      await events.return?.()
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  })
}

function errorMessage(error) {
  if (error instanceof GeminiError) return error.message
  console.error(error)
  return "La rédaction par IA a échoué. Réessayez."
}
