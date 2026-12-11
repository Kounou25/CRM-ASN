"use client"

import { useState } from "react"
import { Download, LoaderCircle } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"

/** Nom du fichier proposé par le serveur (Content-Disposition). */
function fileNameFrom(response) {
  const header = response.headers.get("content-disposition") ?? ""
  return header.match(/filename="([^"]+)"/)?.[1] ?? null
}

/** Télécharge le PDF en affichant un état de chargement pendant sa génération. */
export function useLetterDownload(letterId, reference) {
  const [pending, setPending] = useState(false)

  async function download() {
    if (pending) return
    setPending(true)
    try {
      const response = await fetch(`/courriers/${letterId}/pdf`)
      if (
        !response.ok ||
        !response.headers.get("content-type")?.includes("pdf")
      )
        throw new Error(`HTTP ${response.status}`)
      const url = URL.createObjectURL(await response.blob())
      const link = document.createElement("a")
      link.href = url
      link.download = fileNameFrom(response) ?? `${reference}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch (error) {
      console.error(error)
      toast.error("Le PDF n'a pas pu être généré. Réessayez.")
    } finally {
      setPending(false)
    }
  }

  return { pending, download }
}

/** Bouton principal de la fiche courrier. */
export function LetterDownloadButton({ letterId, reference }) {
  const { pending, download } = useLetterDownload(letterId, reference)
  return (
    <Button onClick={download} disabled={pending}>
      {pending ? <LoaderCircle className="animate-spin" /> : <Download />}
      {pending ? "Génération du PDF..." : "Télécharger le PDF"}
    </Button>
  )
}

/** Icône de téléchargement d'une ligne de la liste. */
export function LetterDownloadIcon({ letterId, reference }) {
  const { pending, download } = useLetterDownload(letterId, reference)
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      onClick={download}
      disabled={pending}
      aria-label={`Télécharger le courrier ${reference} en PDF`}
      title="Télécharger le PDF"
    >
      {pending ? <LoaderCircle className="animate-spin" /> : <Download />}
    </Button>
  )
}
