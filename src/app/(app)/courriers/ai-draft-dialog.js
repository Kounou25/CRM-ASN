"use client"

import { useEffect, useRef, useState } from "react"
import { Sparkles, Square } from "lucide-react"
import { toast } from "sonner"

import { FormField } from "@/components/shared/form-field"
import { SelectField } from "@/components/shared/select-field"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

const TONES = [
  { value: "formel", label: "Formel" },
  { value: "cordial", label: "Cordial" },
  { value: "ferme", label: "Ferme" },
]
const LENGTHS = [
  { value: "court", label: "Court" },
  { value: "moyen", label: "Moyen" },
  { value: "long", label: "Détaillé" },
]

// Attente maximale du début du texte (le serveur réessaie pendant 75 s).
const FIRST_CHUNK_TIMEOUT_MS = 100_000

/** Nettoie le texte final : lignes vides en trop, bloc de code résiduel. */
function tidy(text) {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\n?```\s*$/, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

/**
 * Rédaction du texte du courrier par Gemini, affichée au fil de l'eau dans
 * le champ « Texte du courrier ».
 * - `getContext` lit les champs déjà remplis du formulaire ;
 * - `onSubject` reçoit l'objet proposé (si le champ est vide) ;
 * - `onBodyChange` reçoit le texte au fur et à mesure ;
 * - `onStreamingChange` signale le début et la fin de l'écriture.
 * Pas de <form> ici : le dialogue est rendu dans le formulaire du courrier.
 */
export function AiDraftDialog({
  getContext,
  onSubject,
  onBodyChange,
  onStreamingChange,
}) {
  const [open, setOpen] = useState(false)
  const [instructions, setInstructions] = useState("")
  const [tone, setTone] = useState("formel")
  const [length, setLength] = useState("moyen")
  const [hasBody, setHasBody] = useState(false)
  const [rewrite, setRewrite] = useState(false)
  const [errors, setErrors] = useState({})
  // idle → waiting (tentatives côté serveur) → streaming (texte en cours)
  const [phase, setPhase] = useState("idle")
  const controllerRef = useRef(null)

  // Page quittée pendant la rédaction : on coupe la requête.
  useEffect(() => () => controllerRef.current?.abort(), [])

  function changeOpen(next) {
    if (phase === "waiting") return
    if (next) {
      const filled = Boolean(getContext().body?.trim())
      setHasBody(filled)
      setRewrite(filled)
    }
    setErrors({})
    setOpen(next)
  }

  function stop() {
    controllerRef.current?.abort()
  }

  async function generate() {
    if (instructions.trim().length < 5) {
      setErrors({ instructions: "Indiquez ce que le courrier doit dire." })
      return
    }
    setErrors({})

    const context = getContext()
    const previousBody = context.body ?? ""
    const controller = new AbortController()
    controllerRef.current = controller
    const firstChunkTimer = setTimeout(
      () => controller.abort("timeout"),
      FIRST_CHUNK_TIMEOUT_MS,
    )
    setPhase("waiting")

    let text = ""
    let started = false
    const begin = () => {
      if (started) return
      started = true
      clearTimeout(firstChunkTimer)
      setPhase("streaming")
      setOpen(false)
      onStreamingChange(true)
      onBodyChange("")
    }
    // Rien d'utilisable n'est arrivé : on remet le texte d'origine.
    const restore = () => {
      if (started && !text.trim()) {
        onBodyChange(previousBody)
        started = false
      }
    }

    try {
      const response = await fetch("/courriers/rediger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...context,
          instructions,
          tone,
          length,
          rewrite: hasBody && rewrite,
        }),
        signal: controller.signal,
      })
      const type = response.headers.get("content-type") ?? ""

      if (!type.includes("ndjson")) {
        // Erreur avant le début du texte : réponse JSON (ou page HTML si la
        // session a expiré et que le serveur redirige vers la connexion).
        const result = type.includes("application/json")
          ? await response.json()
          : {
              message: response.redirected
                ? "Session expirée : reconnectez-vous."
                : "Réponse inattendue du serveur. Réessayez.",
            }
        setErrors(result.errors ?? {})
        toast.error(result.message ?? "La rédaction par IA a échoué.")
        return
      }

      const reader = response.body
        .pipeThrough(new TextDecoderStream())
        .getReader()
      let buffer = ""
      let failure = null
      let complete = false
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += value
        const lines = buffer.split("\n")
        buffer = lines.pop()
        for (const line of lines) {
          if (!line.trim()) continue
          const event = JSON.parse(line)
          if (event.type === "subject") onSubject(event.value)
          else if (event.type === "text") {
            begin()
            text += event.value
            onBodyChange(text)
          } else if (event.type === "error") failure = event.message
          else if (event.type === "done") complete = true
        }
      }

      if (failure || !complete) {
        restore()
        toast.error(failure ?? "La rédaction a été interrompue. Réessayez.")
      } else {
        toast.success("Texte rédigé. Relisez-le avant d'enregistrer.")
      }
    } catch {
      if (controller.signal.aborted) {
        if (controller.signal.reason === "timeout")
          toast.error("La rédaction prend trop de temps. Réessayez.")
        else if (started) {
          restore()
          toast.info("Rédaction arrêtée.")
        }
      } else {
        restore()
        toast.error("Impossible de joindre le serveur. Vérifiez la connexion.")
      }
    } finally {
      clearTimeout(firstChunkTimer)
      controllerRef.current = null
      setPhase("idle")
      if (started) {
        onStreamingChange(false)
        onBodyChange(tidy(text))
      } else {
        onStreamingChange(false)
      }
    }
  }

  if (phase === "streaming")
    return (
      <div className="flex items-center gap-2">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Sparkles className="size-3.5 animate-pulse" />
          Rédaction en cours...
        </span>
        <Button type="button" variant="outline" size="sm" onClick={stop}>
          <Square />
          Arrêter
        </Button>
      </div>
    )

  const isWaiting = phase === "waiting"
  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <Sparkles />
          Rédiger avec l&apos;IA
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Rédiger avec l&apos;IA</DialogTitle>
          <DialogDescription>
            Décrivez ce que le courrier doit dire. Le destinataire, l&apos;objet
            et le client choisis dans le formulaire sont pris en compte. Le
            texte s&apos;écrit ensuite directement dans le courrier.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <FormField
            id="ai_instructions"
            label="Points clés"
            required
            error={errors.instructions}
            hint="Faits, dates, montants, demande précise : l'IA n'invente rien."
          >
            <Textarea
              id="ai_instructions"
              rows={6}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder={
                "Ex. : Proposer un renfort de 2 agents de nuit sur le site de l'entrepôt à partir du 1er janvier, suite aux tentatives d'intrusion de novembre. Demander un rendez-vous pour en discuter."
              }
              aria-invalid={!!errors.instructions}
              disabled={isWaiting}
              autoFocus
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="ai_tone" label="Ton">
              <SelectField
                id="ai_tone"
                options={TONES}
                value={tone}
                onValueChange={setTone}
                disabled={isWaiting}
              />
            </FormField>
            <FormField id="ai_length" label="Longueur">
              <SelectField
                id="ai_length"
                options={LENGTHS}
                value={length}
                onValueChange={setLength}
                disabled={isWaiting}
              />
            </FormField>
          </div>

          {hasBody && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="ai_rewrite"
                  checked={rewrite}
                  onCheckedChange={(checked) => setRewrite(checked === true)}
                  disabled={isWaiting}
                />
                <Label htmlFor="ai_rewrite" className="font-normal">
                  Partir du texte actuel pour l&apos;améliorer
                </Label>
              </div>
              <p className="text-xs text-muted-foreground">
                Le texte actuel du courrier sera remplacé par la proposition.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={isWaiting ? stop : () => changeOpen(false)}
          >
            Annuler
          </Button>
          <Button type="button" onClick={generate} loading={isWaiting}>
            {!isWaiting && <Sparkles />}
            {isWaiting ? "Connexion à Gemini..." : "Générer le texte"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
