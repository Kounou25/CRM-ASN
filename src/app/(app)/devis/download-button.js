"use client"

import { useState } from "react"
import { ChevronDown, Download, LoaderCircle } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { QUOTE_TEMPLATE_OPTIONS } from "@/config/quote-templates"

/** Nom du fichier proposé par le serveur (Content-Disposition). */
function fileNameFrom(response) {
  const header = response.headers.get("content-disposition") ?? ""
  return header.match(/filename="([^"]+)"/)?.[1] ?? null
}

/** Télécharge le PDF en affichant un état de chargement pendant sa génération. */
function useQuoteDownload(quoteId, reference) {
  const [pending, setPending] = useState(false)

  async function download(template = "classique") {
    if (pending) return
    setPending(true)
    try {
      const response = await fetch(
        `/devis/${quoteId}/pdf?modele=${encodeURIComponent(template)}`,
      )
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

/** Bouton principal de la fiche devis, avec choix du modèle. */
export function QuoteDownloadButton({ quoteId, reference }) {
  const { pending, download } = useQuoteDownload(quoteId, reference)

  return (
    <div className="flex">
      <Button
        onClick={() => download("classique")}
        disabled={pending}
        className="rounded-r-none"
      >
        {pending ? <LoaderCircle className="animate-spin" /> : <Download />}
        {pending ? "Génération du PDF..." : "Télécharger le PDF"}
      </Button>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            size="icon"
            disabled={pending}
            aria-label="Choisir le modèle du PDF"
            className="rounded-l-none border-l border-primary-foreground/25"
          >
            <ChevronDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel>Modèle du PDF</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {QUOTE_TEMPLATE_OPTIONS.map((option) => (
            <DropdownMenuItem
              key={option.value}
              onSelect={() => download(option.value)}
              className="flex-col items-start gap-0"
            >
              <span>{option.label}</span>
              <span className="text-xs text-muted-foreground">
                {option.description}
              </span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

/** Icône de téléchargement d'une ligne de la liste (modèle classique). */
export function QuoteDownloadIcon({ quoteId, reference }) {
  const { pending, download } = useQuoteDownload(quoteId, reference)

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      onClick={() => download()}
      disabled={pending}
      aria-label={`Télécharger le devis ${reference} en PDF`}
      title="Télécharger le PDF"
    >
      {pending ? <LoaderCircle className="animate-spin" /> : <Download />}
    </Button>
  )
}
