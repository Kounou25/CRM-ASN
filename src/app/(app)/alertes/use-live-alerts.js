"use client"

import { useCallback, useEffect, useState } from "react"

import { ALERT_FIELDS } from "@/config/alerts"
import { OPEN_ALERT_STATUSES } from "@/config/labels"
import { createClient } from "@/lib/supabase/client"

// Filet de sécurité si la connexion temps réel est coupée (réseau, veille).
const POLL_MS = 15_000

/**
 * Alertes à traiter, tenues à jour par Supabase Realtime : chaque changement
 * relit la liste (le client n'est pas dans l'événement). `online` vaut false
 * quand la dernière lecture a échoué, `live` quand le temps réel est actif.
 */
export function useLiveAlerts(initial) {
  const [alerts, setAlerts] = useState(initial)
  const [live, setLive] = useState(false)
  const [online, setOnline] = useState(true)
  const [supabase] = useState(createClient)

  const refresh = useCallback(async () => {
    const { data, error } = await supabase
      .from("alerts")
      .select(ALERT_FIELDS)
      .in("status", OPEN_ALERT_STATUSES)
      .order("triggered_at", { ascending: false })
    setOnline(!error)
    if (!error) setAlerts(data)
  }, [supabase])

  useEffect(() => {
    const channel = supabase
      .channel("alertes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "alerts" },
        refresh,
      )
      .subscribe((status) => {
        setLive(status === "SUBSCRIBED")
        // Rattrape ce qui est arrivé avant l'abonnement ou pendant une coupure.
        if (status === "SUBSCRIBED") refresh()
      })
    const timer = setInterval(refresh, POLL_MS)
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh()
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", onVisible)
      supabase.removeChannel(channel)
    }
  }, [supabase, refresh])

  return { alerts, live, online, refresh }
}
