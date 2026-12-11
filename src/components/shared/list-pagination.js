"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useListNavigation } from "@/components/shared/list-toolbar"

/** Pied de liste : nombre de résultats et pagination. */
export function ListPagination({ total, page, pageSize }) {
  const { update, isPending } = useListNavigation()
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1
  const last = Math.min(total, page * pageSize)

  return (
    <div className="flex items-center justify-between gap-2 border-t px-3 py-2 text-xs text-muted-foreground">
      <span data-numeric>
        {total === 0
          ? "0 résultat"
          : `${first}-${last} sur ${total} ${total > 1 ? "résultats" : "résultat"}`}
      </span>
      {pageCount > 1 && (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={page <= 1 || isPending}
            onClick={() => update({ page: String(page - 1) })}
            aria-label="Page précédente"
          >
            <ChevronLeft />
          </Button>
          <span data-numeric className="px-1">
            {page} / {pageCount}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={page >= pageCount || isPending}
            onClick={() => update({ page: String(page + 1) })}
            aria-label="Page suivante"
          >
            <ChevronRight />
          </Button>
        </div>
      )}
    </div>
  )
}
