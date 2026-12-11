"use client"

import { Suspense, useEffect, useMemo, useState } from "react"
import {
  usePathname,
  useRouter as useNextRouter,
  useSearchParams,
} from "next/navigation"

/**
 * Barre de progression en haut de l'écran pendant les changements de page.
 * Elle démarre dès le clic sur un lien interne ou un appel router.push /
 * replace / back (via le useRouter de ce module), et se termine quand la
 * nouvelle adresse est affichée.
 */

const listeners = new Set()

export function startNavigationProgress() {
  for (const listener of listeners) listener()
}

/** Même API que le useRouter de Next.js, avec la barre de progression. */
export function useRouter() {
  const router = useNextRouter()
  return useMemo(
    () => ({
      ...router,
      push: (...args) => {
        startNavigationProgress()
        return router.push(...args)
      },
      replace: (...args) => {
        startNavigationProgress()
        return router.replace(...args)
      },
      back: () => {
        startNavigationProgress()
        return router.back()
      },
    }),
    [router],
  )
}

function isInternalNavigation(event) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return false
  const link = event.target.closest?.("a[href]")
  if (!link || link.hasAttribute("download")) return false
  if (link.target && link.target !== "_self") return false
  const url = new URL(link.href, window.location.href)
  if (url.origin !== window.location.origin) return false
  // Fichiers servis par des routes (PDF, pièces jointes) : pas de page.
  if (/\/(pdf|piece-jointe)(\/|$)/.test(url.pathname)) return false
  const current = window.location
  return url.pathname !== current.pathname || url.search !== current.search
}

const MAX_DURATION = 12_000

function ProgressBar() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const location = `${pathname}?${searchParams}`

  // idle -> loading (progression lente) -> done (100 %, puis disparition)
  const [phase, setPhase] = useState("idle")
  const [width, setWidth] = useState(0)
  const [lastLocation, setLastLocation] = useState(location)

  // La nouvelle page est affichée : on termine la barre.
  if (location !== lastLocation) {
    setLastLocation(location)
    if (phase === "loading") {
      setPhase("done")
      setWidth(100)
    }
  }

  useEffect(() => {
    const start = () => {
      setPhase("loading")
      setWidth((w) => (w > 0 && w < 100 ? w : 8))
    }
    const onClick = (event) => {
      if (isInternalNavigation(event)) start()
    }
    listeners.add(start)
    document.addEventListener("click", onClick)
    return () => {
      listeners.delete(start)
      document.removeEventListener("click", onClick)
    }
  }, [])

  useEffect(() => {
    if (phase === "loading") {
      // Avance de plus en plus lentement, sans jamais atteindre 100 %.
      const tick = setInterval(
        () => setWidth((w) => Math.min(90, w + (90 - w) * 0.12)),
        200,
      )
      const timeout = setTimeout(() => {
        setPhase("done")
        setWidth(100)
      }, MAX_DURATION)
      return () => {
        clearInterval(tick)
        clearTimeout(timeout)
      }
    }
    if (phase === "done") {
      const hide = setTimeout(() => {
        setPhase("idle")
        setWidth(0)
      }, 300)
      return () => clearTimeout(hide)
    }
  }, [phase])

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-0.5"
    >
      <div
        className="h-full bg-primary shadow-[0_0_8px] shadow-primary/60 transition-[width,opacity] duration-200 ease-out"
        style={{
          width: `${width}%`,
          opacity: phase === "idle" ? 0 : 1,
        }}
      />
    </div>
  )
}

export function NavigationProgress() {
  return (
    <Suspense fallback={null}>
      <ProgressBar />
    </Suspense>
  )
}
