"use client"

import Link from "next/link"
import { useRouter } from "@/components/layout/navigation-progress"
import {
  Copy,
  Download,
  ExternalLink,
  Eye,
  LoaderCircle,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react"

import { ConfirmAction } from "@/components/shared/confirm-action"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { deleteLetter, duplicateLetter } from "./actions"
import { useLetterDownload } from "./download-button"

/** Menu d'actions d'un courrier dans la liste. */
export function LetterRowActions({ letter, canEdit }) {
  const router = useRouter()
  const { pending, download } = useLetterDownload(letter.id, letter.reference)

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Actions sur le courrier ${letter.reference}`}
        >
          {pending ? (
            <LoaderCircle className="animate-spin" />
          ) : (
            <MoreHorizontal />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem asChild>
          <Link href={`/courriers/${letter.id}`}>
            <Eye />
            Ouvrir
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a
            href={`/courriers/${letter.id}/pdf?apercu=1`}
            target="_blank"
            rel="noopener"
          >
            <ExternalLink />
            Aperçu du PDF
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem disabled={pending} onSelect={() => download()}>
          <Download />
          Télécharger le PDF
        </DropdownMenuItem>
        {canEdit && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href={`/courriers/${letter.id}/modifier`}>
                <Pencil />
                Modifier
              </Link>
            </DropdownMenuItem>
            <ConfirmAction
              title="Dupliquer ce courrier ?"
              description="Une copie est créée avec une nouvelle référence, datée d'aujourd'hui."
              confirmLabel="Dupliquer"
              action={duplicateLetter.bind(null, letter.id)}
              onDone={(result) =>
                router.push(`/courriers/${result.id}/modifier`)
              }
              trigger={
                <DropdownMenuItem onSelect={(event) => event.preventDefault()}>
                  <Copy />
                  Dupliquer
                </DropdownMenuItem>
              }
            />
            <ConfirmAction
              title="Supprimer ce courrier ?"
              description={`Le courrier ${letter.reference} sera supprimé définitivement.`}
              confirmLabel="Supprimer"
              destructive
              action={deleteLetter.bind(null, letter.id)}
              trigger={
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={(event) => event.preventDefault()}
                >
                  <Trash2 />
                  Supprimer
                </DropdownMenuItem>
              }
            />
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
