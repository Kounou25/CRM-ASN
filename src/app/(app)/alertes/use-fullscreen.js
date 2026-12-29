"use client"

import { useCallback, useEffect, useState } from "react"

/**
 * Mode plein écran. C'est la page entière qui passe en plein écran, pas
 * seulement la carte : les dialogues et notifications restent ainsi visibles.
 * Là où le navigateur le refuse (iPhone), la carte remplit quand même la fenêtre.
 */
export function useFullscreen() {
  const [full, setFull] = useState(false)

  const enter = useCallback(() => {
    setFull(true)
    document.documentElement.requestFullscreen?.().catch(() => {})
  }, [])

  const exit = useCallback(() => {
    setFull(false)
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  }, [])

  useEffect(() => {
    if (!full) return
    // Échap ou F11 : le navigateur a déjà quitté le plein écran.
    const onChange = () => {
      if (!document.fullscreenElement) setFull(false)
    }
    const onKeyDown = (event) => {
      const dialogOpen = document.querySelector("[role=dialog]")
      if (event.key === "Escape" && !dialogOpen) exit()
    }
    const { overflow } = document.body.style
    document.body.style.overflow = "hidden"
    document.addEventListener("fullscreenchange", onChange)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.body.style.overflow = overflow
      document.removeEventListener("fullscreenchange", onChange)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [full, exit])

  // Changement de page : on ne laisse pas le navigateur en plein écran.
  useEffect(
    () => () => {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    },
    [],
  )

  return { full, enter, exit }
}
