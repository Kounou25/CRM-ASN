"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import Link from "next/link"
import { Inbox, Paperclip } from "lucide-react"

import { useRouter } from "@/components/layout/navigation-progress"
import { useListTransition } from "@/components/shared/list-toolbar"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatDate } from "@/lib/format"
import { cn } from "@/lib/utils"
import { loadMoreMessages } from "./actions"
import { senderName } from "./mail-status"

const folderHref = (path) => `/mails?dossier=${encodeURIComponent(path)}`

/**
 * Liste des dossiers. Au clic, le dossier devient actif tout de suite et la
 * liste des messages passe en chargement pendant la lecture de la boîte.
 */
export function FolderNav({ folders, activePath, unread }) {
  const router = useRouter()
  const [isPending, startTransition] = useListTransition()
  const [target, setTarget] = useState(null)
  const current = isPending && target ? target : activePath

  function open(event, path) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return
    event.preventDefault()
    if (path === current) return
    setTarget(path)
    startTransition(() => router.push(folderHref(path)))
  }

  return (
    <nav
      aria-label="Dossiers"
      className="flex gap-1 overflow-x-auto rounded-lg border bg-card p-2 lg:flex-col lg:self-start"
    >
      {folders.map((f) => {
        const active = f.path === current
        return (
          <Link
            key={f.path}
            href={folderHref(f.path)}
            onClick={(event) => open(event, f.path)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors hover:bg-accent",
              active &&
                "bg-sidebar-active font-medium text-sidebar-active-foreground",
            )}
          >
            <span className="truncate">{f.label}</span>
            {active && !isPending && unread > 0 && (
              <span className="text-xs" data-numeric>
                {unread}
              </span>
            )}
          </Link>
        )
      })}
    </nav>
  )
}

function RowSkeletons({ count }) {
  return Array.from({ length: count }).map((_, i) => (
    <div key={i} className="space-y-2 px-4 py-3">
      <div className="flex justify-between gap-4">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-12" />
      </div>
      <Skeleton className="h-3.5 w-2/3" />
    </div>
  ))
}

/** Messages du dossier, remplacés par un squelette pendant un chargement. */
export function MessageListBody({ children }) {
  const [isPending] = useListTransition()
  if (!isPending) return children
  return (
    <div className="divide-y" aria-busy="true" aria-label="Chargement">
      <RowSkeletons count={8} />
    </div>
  )
}

const timeFormat = new Intl.DateTimeFormat("fr-FR", {
  timeStyle: "short",
  timeZone: "Africa/Niamey",
})

/** Heure pour les messages du jour (`today`, calculé côté serveur), date sinon. */
function shortDate(iso, today) {
  if (!iso) return ""
  const day = formatDate(iso)
  return day === today ? timeFormat.format(new Date(iso)) : day
}

function MessageRow({ message: m, folder, sentFolder, today }) {
  const who = sentFolder ? `À : ${senderName(m.to)}` : senderName(m.from)
  return (
    <li>
      <Link
        href={`/mails/message?dossier=${encodeURIComponent(folder)}&uid=${m.uid}`}
        className="flex items-start gap-3 px-4 py-3 hover:bg-accent/60"
      >
        <span
          aria-hidden
          className={cn(
            "mt-1.5 size-2 shrink-0 rounded-full",
            m.seen ? "bg-transparent" : "bg-primary",
          )}
        />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-3">
            <span
              className={cn("truncate text-sm", !m.seen && "font-semibold")}
            >
              {who}
            </span>
            <span
              className="shrink-0 text-xs text-muted-foreground"
              data-numeric
            >
              {shortDate(m.date, today)}
            </span>
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className={cn(
                "truncate text-sm",
                m.seen ? "text-muted-foreground" : "font-medium",
              )}
            >
              {m.subject}
            </span>
            {m.attachment && (
              <Paperclip
                className="size-3.5 shrink-0 text-muted-foreground"
                aria-label="Pièce jointe"
              />
            )}
          </span>
          {!m.seen && <span className="sr-only">Non lu</span>}
        </span>
      </Link>
    </li>
  )
}

/**
 * Liste des messages chargée par morceaux : les 25 plus récents d'abord,
 * puis les suivants au défilement ou avec « Charger plus ».
 */
export function MessageList({
  folder,
  q,
  sentFolder,
  initialMessages,
  initialHasMore,
  total,
  today,
}) {
  const [messages, setMessages] = useState(initialMessages)
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [page, setPage] = useState(1)
  const [error, setError] = useState(null)
  const [source, setSource] = useState(initialMessages)
  const [isLoading, startLoading] = useTransition()
  const sentinel = useRef(null)

  // Nouvelle lecture du dossier (actualisation, suppression...) : on repart
  // de la première page.
  if (source !== initialMessages) {
    setSource(initialMessages)
    setMessages(initialMessages)
    setHasMore(initialHasMore)
    setPage(1)
    setError(null)
  }

  function loadMore() {
    if (isLoading || !hasMore) return
    setError(null)
    startLoading(async () => {
      const result = await loadMoreMessages({ folder, page: page + 1, q })
      if (!result.ok) {
        setError(result.message)
        return
      }
      setMessages((list) => {
        const known = new Set(list.map((m) => m.uid))
        return [...list, ...result.messages.filter((m) => !known.has(m.uid))]
      })
      setHasMore(result.hasMore)
      setPage((p) => p + 1)
    })
  }

  // Chargement automatique quand le bas de la liste devient visible.
  const loadMoreRef = useRef(loadMore)
  useEffect(() => {
    loadMoreRef.current = loadMore
  })
  useEffect(() => {
    const node = sentinel.current
    if (!node || !hasMore || error) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) loadMoreRef.current()
      },
      { rootMargin: "200px" },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [hasMore, error, page])

  if (messages.length === 0)
    return (
      <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
        <Inbox className="size-6 text-muted-foreground" />
        <p className="text-sm font-medium">
          {q ? "Aucun résultat" : "Aucun message"}
        </p>
        <p className="text-xs text-muted-foreground">
          {q ? "Essayez avec d'autres mots." : "Ce dossier est vide."}
        </p>
      </div>
    )

  return (
    <>
      <ul className="divide-y">
        {messages.map((m) => (
          <MessageRow
            key={m.uid}
            message={m}
            folder={folder}
            sentFolder={sentFolder}
            today={today}
          />
        ))}
      </ul>
      {isLoading && (
        <div className="divide-y border-t" aria-busy="true">
          <RowSkeletons count={3} />
        </div>
      )}
      <div
        ref={sentinel}
        className="flex items-center justify-between gap-2 border-t px-3 py-2 text-xs text-muted-foreground"
      >
        <span data-numeric>
          {messages.length} sur {total} {total > 1 ? "messages" : "message"}
        </span>
        {error && <span className="text-destructive">{error}</span>}
        {hasMore && (
          <Button
            variant="ghost"
            size="sm"
            onClick={loadMore}
            loading={isLoading}
          >
            {error ? "Réessayer" : "Charger plus"}
          </Button>
        )}
      </div>
    </>
  )
}
