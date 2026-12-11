"use client"

import { ImageOff, Trash2 } from "lucide-react"

import { ConfirmAction } from "@/components/shared/confirm-action"
import { Button } from "@/components/ui/button"

/** Grille de photos (URL signées) avec suppression facultative. */
export function PhotoGallery({ photos, onDelete }) {
  if (photos.length === 0) {
    return (
      <p className="flex items-center justify-center gap-2 px-4 py-6 text-sm text-muted-foreground">
        <ImageOff className="size-4" />
        Aucune photo.
      </p>
    )
  }
  return (
    <ul className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">
      {photos.map((photo) => (
        <li
          key={photo.path}
          className="group relative overflow-hidden rounded-md border bg-muted"
        >
          <a
            href={photo.url}
            target="_blank"
            rel="noreferrer"
            className="block aspect-[4/3]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.url}
              alt=""
              className="size-full object-cover"
              loading="lazy"
            />
          </a>
          {onDelete && (
            <ConfirmAction
              title="Supprimer cette photo ?"
              description="La photo sera supprimée définitivement."
              confirmLabel="Supprimer"
              destructive
              action={onDelete.bind(null, photo.path)}
              trigger={
                <Button
                  variant="secondary"
                  size="icon-sm"
                  className="absolute top-1.5 right-1.5"
                  aria-label="Supprimer la photo"
                >
                  <Trash2 />
                </Button>
              }
            />
          )}
        </li>
      ))}
    </ul>
  )
}
