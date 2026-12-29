"use client"

import { useCallback, useEffect, useRef, useState } from "react"

const REPEAT_MS = 4000

/** Deux notes brèves, générées par le navigateur (aucun fichier audio). */
function ring(context) {
  ;[880, 660].forEach((frequency, i) => {
    const start = context.currentTime + i * 0.25
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = "square"
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.23)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(start)
    oscillator.stop(start + 0.25)
  })
}

/**
 * Sonnerie répétée tant que `active` est vrai. Les navigateurs bloquent le son
 * avant un premier clic dans la page : `ready` vaut false tant qu'il est bloqué.
 */
export function useAlarm(active) {
  const context = useRef(null)
  const [ready, setReady] = useState(false)
  const [muted, setMuted] = useState(false)

  const unlock = useCallback(async () => {
    await context.current?.resume()
    setReady(context.current?.state === "running")
  }, [])

  useEffect(() => {
    const audio = new AudioContext()
    context.current = audio
    const sync = () => setReady(audio.state === "running")
    audio.addEventListener("statechange", sync)
    // N'importe quel clic dans la page suffit à débloquer le son.
    window.addEventListener("pointerdown", unlock)
    return () => {
      window.removeEventListener("pointerdown", unlock)
      audio.removeEventListener("statechange", sync)
      audio.close()
      context.current = null
    }
  }, [unlock])

  useEffect(() => {
    if (!active || !ready || muted) return
    ring(context.current)
    const timer = setInterval(() => {
      if (context.current) ring(context.current)
    }, REPEAT_MS)
    return () => clearInterval(timer)
  }, [active, ready, muted])

  return { ready, muted, setMuted }
}
