import "server-only"

/**
 * Appel à l'API Gemini en streaming (REST streamGenerateContent, format SSE),
 * côté serveur uniquement. La clé GEMINI_API_KEY n'est jamais envoyée au
 * navigateur.
 *
 * Tant qu'aucun texte n'est arrivé, une erreur passagère (503 « high demand »,
 * 429, délai dépassé) déclenche un nouvel essai, puis le modèle de repli
 * suivant. Une fois le texte commencé, une coupure est signalée telle quelle.
 */
const API_URL = "https://generativelanguage.googleapis.com/v1beta/models"
// 3.6 Flash d'abord : stable, rapide et moins demandé que 3.8 Flash.
const DEFAULT_MODELS = [
  "gemini-3.6-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
]
const FIRST_CHUNK_TIMEOUT_MS = 25_000 // attente du premier morceau, par essai
const TOTAL_BUDGET_MS = 75_000 // avant le premier morceau, tous essais confondus
const IDLE_TIMEOUT_MS = 30_000 // silence maximal entre deux morceaux
const ATTEMPTS_PER_MODEL = 2
const RETRY_DELAY_MS = 1_500

export class GeminiError extends Error {}

/** Erreur passagère (surcharge, quota, délai) : on peut réessayer. */
class TransientError extends Error {}
/** Modèle inconnu : on passe au modèle suivant. */
class ModelError extends Error {}

// Désactivé si l'API refuse le réglage de réflexion.
let useThinkingConfig = true

export function isGeminiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY?.trim())
}

function modelChain() {
  const main = process.env.GEMINI_MODEL?.trim()
  const fallbacks = process.env.GEMINI_FALLBACK_MODELS?.split(",")
    .map((m) => m.trim())
    .filter(Boolean)
  return [...new Set([main, ...(fallbacks ?? DEFAULT_MODELS)].filter(Boolean))]
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Produit le texte du modèle morceau par morceau.
 * `signal` (facultatif) interrompt la génération, par exemple si le
 * navigateur ferme la connexion.
 */
export async function* streamText({ system, prompt, signal }) {
  const apiKey = process.env.GEMINI_API_KEY?.trim()
  if (!apiKey)
    throw new GeminiError(
      "La rédaction par IA n'est pas configurée : ajoutez GEMINI_API_KEY dans .env.local puis redémarrez l'application.",
    )

  const deadline = Date.now() + TOTAL_BUDGET_MS
  let lastTransient = null

  for (const model of modelChain()) {
    for (let attempt = 1; attempt <= ATTEMPTS_PER_MODEL; attempt++) {
      if (signal?.aborted) return
      const remaining = deadline - Date.now()
      if (remaining < 3_000) overloaded(lastTransient)
      const started = Date.now()
      let stream
      try {
        stream = await openStream({
          apiKey,
          model,
          system,
          prompt,
          signal,
          firstChunkTimeoutMs: Math.min(FIRST_CHUNK_TIMEOUT_MS, remaining),
        })
      } catch (error) {
        if (signal?.aborted) return
        console.warn(
          `Gemini : ${model}, essai ${attempt}, échec en ${Date.now() - started} ms : ${error.message}`,
        )
        if (error instanceof ModelError) break // modèle suivant
        if (!(error instanceof TransientError)) throw error
        lastTransient = error
        if (attempt < ATTEMPTS_PER_MODEL) await wait(RETRY_DELAY_MS)
        continue
      }

      console.info(
        `Gemini : ${model} commence à répondre après ${Date.now() - started} ms`,
      )
      yield stream.first
      try {
        yield* stream.rest
      } catch (error) {
        if (signal?.aborted) return
        console.warn(
          `Gemini : ${model}, réponse interrompue : ${error.message}`,
        )
        throw new GeminiError(
          "La rédaction a été interrompue. Le début du texte est conservé : réessayez ou complétez-le.",
        )
      } finally {
        stream.close()
      }
      console.info(`Gemini : ${model} a terminé en ${Date.now() - started} ms`)
      return
    }
  }
  overloaded(lastTransient)
}

function overloaded(lastError) {
  throw new GeminiError(
    lastError?.quota
      ? "Quota Gemini atteint. Patientez une minute puis réessayez."
      : "Gemini est surchargé en ce moment. Réessayez dans quelques minutes.",
  )
}

/**
 * Ouvre le flux et attend le premier morceau de texte.
 * Renvoie { first, rest, close } ; `rest` produit la suite du texte.
 */
async function openStream({
  apiKey,
  model,
  system,
  prompt,
  signal,
  firstChunkTimeoutMs,
}) {
  const controller = new AbortController()
  let timedOut = false
  let timer = null
  const arm = (ms) => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, ms)
  }
  const onAbort = () => controller.abort()
  signal?.addEventListener("abort", onAbort, { once: true })
  const close = () => {
    clearTimeout(timer)
    signal?.removeEventListener("abort", onAbort)
    controller.abort()
  }

  arm(firstChunkTimeoutMs)
  try {
    const response = await fetch(
      `${API_URL}/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          // Réflexion réduite : un courrier n'en a pas besoin et le texte
          // commence à arriver bien plus vite.
          ...(useThinkingConfig && {
            generationConfig: { thinkingConfig: { thinkingLevel: "low" } },
          }),
        }),
        signal: controller.signal,
        cache: "no-store",
      },
    )

    if (!response.ok) {
      const data = await response.json().catch(() => null)
      const status = response.status
      const detail = data?.error?.message ?? `HTTP ${status}`
      if (status === 401 || status === 403 || /api key/i.test(detail))
        throw new GeminiError(
          "La clé GEMINI_API_KEY est refusée par Google. Vérifiez-la dans .env.local.",
        )
      if (status === 400 && useThinkingConfig && /thinking/i.test(detail)) {
        useThinkingConfig = false
        close()
        return openStream({
          apiKey,
          model,
          system,
          prompt,
          signal,
          firstChunkTimeoutMs,
        })
      }
      if (status === 404) throw new ModelError(detail)
      if (status === 429 || status >= 500) {
        const error = new TransientError(`${status} ${detail}`)
        error.quota = status === 429
        throw error
      }
      console.error("Gemini :", status, detail)
      throw new GeminiError("La rédaction par IA a échoué. Réessayez.")
    }

    const texts = textChunks(
      response.body,
      () => arm(IDLE_TIMEOUT_MS),
      controller.signal,
    )
    const { value: first, done } = await texts.next()
    if (done) throw new TransientError("réponse vide")
    return { first, rest: texts, close }
  } catch (error) {
    close()
    if (timedOut) throw new TransientError("délai dépassé")
    if (error instanceof GeminiError || error instanceof TransientError)
      throw error
    if (error instanceof ModelError) throw error
    if (error?.name === "AbortError") throw error
    console.error("Gemini :", error)
    throw new GeminiError(
      "Impossible de joindre Gemini. Vérifiez la connexion internet du serveur.",
    )
  }
}

/** Lit les événements SSE de Gemini et produit les morceaux de texte. */
async function* textChunks(body, onActivity, signal) {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader()
  // Délai dépassé ou arrêt demandé : on coupe la lecture du flux.
  const onAbort = () => reader.cancel().catch(() => {})
  signal.addEventListener("abort", onAbort, { once: true })
  let buffer = ""
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (signal.aborted) throw new TransientError("délai dépassé")
      if (done) break
      onActivity()
      buffer += value
      const events = buffer.split(/\r?\n\r?\n/)
      buffer = events.pop()
      for (const event of events) {
        const text = eventText(event)
        if (text) yield text
      }
    }
    const text = eventText(buffer)
    if (text) yield text
  } finally {
    signal.removeEventListener("abort", onAbort)
    reader.releaseLock()
  }
}

function eventText(event) {
  const payload = event
    .split(/\r?\n/)
    .filter((l) => l.startsWith("data:"))
    .map((l) => l.slice(5).trim())
    .join("")
  if (!payload) return ""
  let data
  try {
    data = JSON.parse(payload)
  } catch {
    return ""
  }
  if (data?.error) throw new TransientError(data.error.message ?? "erreur")
  if (data?.promptFeedback?.blockReason)
    throw new GeminiError(
      "Gemini a refusé cette demande. Reformulez les consignes.",
    )
  return (data?.candidates?.[0]?.content?.parts ?? [])
    .filter((part) => !part.thought && typeof part.text === "string")
    .map((part) => part.text)
    .join("")
}
