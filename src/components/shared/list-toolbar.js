"use client"

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useTransition,
} from "react"
import { usePathname, useSearchParams } from "next/navigation"

import { useRouter } from "@/components/layout/navigation-progress"
import { LoaderCircle, Search } from "lucide-react"

import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

/**
 * Transition partagée par tous les contrôles d'une même liste (recherche,
 * pagination, dossiers...) : la liste peut ainsi afficher son état de
 * chargement quel que soit le contrôle utilisé.
 */
const ListTransitionContext = createContext(null)

export function ListTransitionProvider({ children }) {
  const [isPending, startTransition] = useTransition()
  return (
    <ListTransitionContext.Provider value={[isPending, startTransition]}>
      {children}
    </ListTransitionContext.Provider>
  )
}

/** [isPending, startTransition] de la liste, ou une transition locale. */
export function useListTransition() {
  const shared = useContext(ListTransitionContext)
  const local = useTransition()
  return shared ?? local
}

/** Met à jour un ou plusieurs paramètres de l'URL et revient en page 1. */
export function useListNavigation() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useListTransition()

  function update(changes) {
    const params = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === "" || value === "all") params.delete(key)
      else params.set(key, value)
    }
    if (!("page" in changes)) params.delete("page")
    const query = params.toString()
    startTransition(() => {
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      })
    })
  }

  return { searchParams, update, isPending }
}

/**
 * Barre de recherche et de filtres d'une liste, synchronisée avec l'URL.
 * `filters` : [{ param, label, options: [{ value, label }] }]
 */
export function ListToolbar({ searchPlaceholder, filters = [], children }) {
  const { searchParams, update, isPending } = useListNavigation()
  const [query, setQuery] = useState(searchParams.get("q") ?? "")

  // Recherche différée pour ne pas recharger à chaque frappe.
  useEffect(() => {
    const current = searchParams.get("q") ?? ""
    if (query === current) return
    const timer = setTimeout(() => update({ q: query }), 300)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  return (
    <div className="flex flex-col gap-2 border-b p-3 sm:flex-row sm:flex-wrap sm:items-center">
      {searchPlaceholder && (
        <div className="relative w-full sm:max-w-xs">
          {isPending ? (
            <LoaderCircle className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
          ) : (
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          )}
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="pl-8"
          />
        </div>
      )}
      {filters.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {filters.map((filter) => (
            <Select
              key={filter.param}
              value={searchParams.get(filter.param) ?? "all"}
              onValueChange={(value) => update({ [filter.param]: value })}
            >
              <SelectTrigger
                size="sm"
                className="h-8 w-full sm:w-auto sm:min-w-36"
                aria-label={filter.label}
              >
                <SelectValue placeholder={filter.label} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {filter.allLabel ?? `${filter.label} : tous`}
                </SelectItem>
                {filter.options.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ))}
        </div>
      )}
      {children}
    </div>
  )
}
