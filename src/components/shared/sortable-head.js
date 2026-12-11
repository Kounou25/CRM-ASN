"use client"

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react"

import { useListNavigation } from "@/components/shared/list-toolbar"

/** En-tête de colonne cliquable qui trie la liste via l'URL. */
export function SortableHead({ column, defaultSort, children }) {
  const { searchParams, update } = useListNavigation()
  const sort = searchParams.get("sort") ?? defaultSort
  const dir = searchParams.get("dir") ?? "asc"
  const isActive = sort === column
  const Icon = !isActive ? ArrowUpDown : dir === "desc" ? ArrowDown : ArrowUp

  return (
    <button
      type="button"
      onClick={() =>
        update({
          sort: column,
          dir: isActive && dir === "asc" ? "desc" : "asc",
        })
      }
      className="-ml-1 inline-flex items-center gap-1 rounded px-1 py-0.5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
    >
      {children}
      <Icon className={isActive ? "size-3.5" : "size-3.5 opacity-40"} />
    </button>
  )
}
