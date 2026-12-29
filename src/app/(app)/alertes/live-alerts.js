"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import {
  List,
  Maximize,
  Minimize,
  Navigation,
  Phone,
  Siren,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from "lucide-react"
import { toast } from "sonner"

import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { directionsUrl } from "@/config/alerts"
import { formatDateTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import { AcknowledgeButton } from "./acknowledge-button"
import { AlertStatusDialog } from "./status-dialog"
import { AlertsMap } from "./alerts-map"
import { useAlarm } from "./use-alarm"
import { useFullscreen } from "./use-fullscreen"
import { useLiveAlerts } from "./use-live-alerts"

/** « il y a 3 min », recalculé toutes les 30 secondes ; l'heure exacte au départ. */
function Elapsed({ since }) {
  const [label, setLabel] = useState(null)
  useEffect(() => {
    const update = () => {
      const minutes = Math.floor((Date.now() - new Date(since)) / 60_000)
      if (minutes < 1) setLabel("à l'instant")
      else if (minutes < 60) setLabel(`il y a ${minutes} min`)
      else if (minutes < 1440) setLabel(`il y a ${Math.floor(minutes / 60)} h`)
      else setLabel(`il y a ${Math.floor(minutes / 1440)} j`)
    }
    update()
    const timer = setInterval(update, 30_000)
    return () => clearInterval(timer)
  }, [since])
  return (
    <time dateTime={since} title={formatDateTime(since)} data-numeric>
      {label ?? formatDateTime(since)}
    </time>
  )
}

function ConnectionStatus({ live, online }) {
  if (!online)
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1.5 text-xs text-destructive-text"
      >
        <WifiOff className="size-3.5" />
        Connexion perdue, nouvel essai automatique
      </span>
    )
  return (
    <span
      role="status"
      className={cn(
        "inline-flex items-center gap-1.5 text-xs",
        live ? "text-success-text" : "text-warning-text",
      )}
    >
      <Wifi className="size-3.5" />
      {live ? "En direct" : "Actualisation toutes les 15 secondes"}
    </span>
  )
}

function AlertCard({ alert, selected, writable, onSelect, onDone }) {
  const { client } = alert
  return (
    <li
      data-selected={selected}
      className={cn(
        "grid gap-2 border-l-2 border-l-transparent px-4 py-3",
        alert.status === "nouvelle" && "bg-destructive/5",
        selected && "border-l-primary",
      )}
    >
      <button
        type="button"
        onClick={() => onSelect(alert.id)}
        aria-pressed={selected}
        className="grid gap-1 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/25"
      >
        <span className="flex items-start justify-between gap-2">
          <span className="min-w-0 text-sm font-semibold break-words">
            {client.name}
          </span>
          <StatusBadge status={alert.status} />
        </span>
        <span className="text-xs text-muted-foreground">
          {alert.reference} · <Elapsed since={alert.triggered_at} />
        </span>
        {alert.message && (
          <span className="text-sm break-words">{alert.message}</span>
        )}
      </button>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        {client.phone && (
          <a
            href={`tel:${client.phone.replace(/[^+\d]/g, "")}`}
            className="inline-flex items-center gap-1 text-primary hover:underline"
          >
            <Phone className="size-3.5" />
            {client.phone}
          </a>
        )}
        <a
          href={directionsUrl(alert)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-primary hover:underline"
        >
          <Navigation className="size-3.5" />
          Itinéraire
        </a>
        <Link
          href={`/alertes/${alert.id}`}
          className="text-primary hover:underline"
        >
          Ouvrir la fiche
        </Link>
      </div>
      {writable && (
        <div className="flex flex-wrap gap-2">
          {alert.status === "nouvelle" && (
            <AcknowledgeButton alert={alert} size="sm" onDone={onDone} />
          )}
          <AlertStatusDialog alert={alert} size="sm" onDone={onDone} />
        </div>
      )}
    </li>
  )
}

/** Carte et liste des alertes à traiter, mises à jour sans recharger la page. */
export function LiveAlerts({ initialAlerts, writable }) {
  const { alerts, live, online, refresh } = useLiveAlerts(initialAlerts)
  const [selectedId, setSelectedId] = useState(null)
  const { full, enter, exit } = useFullscreen()
  // En plein écran, la liste est un panneau repliable posé sur la carte.
  const [panelOpen, setPanelOpen] = useState(false)
  const known = useRef(new Set(initialAlerts.map((a) => a.id)))
  const newCount = alerts.filter((a) => a.status === "nouvelle").length
  const { ready, muted, setMuted } = useAlarm(newCount > 0)

  // Une alerte jamais vue : notification et recentrage de la carte.
  useEffect(() => {
    const arrived = alerts.filter((a) => !known.current.has(a.id))
    if (arrived.length === 0) return
    arrived.forEach((a) => {
      known.current.add(a.id)
      toast.error(`Nouvelle alerte : ${a.client.name}`, {
        description: a.reference,
        duration: 15_000,
      })
    })
    setSelectedId(arrived[0].id)
    setPanelOpen(true)
  }, [alerts])

  // Visible dans l'onglet même si une autre page est au premier plan.
  useEffect(() => {
    const title = document.title.replace(/^\(\d+\) /, "")
    document.title = newCount > 0 ? `(${newCount}) ${title}` : title
    return () => {
      document.title = title
    }
  }, [newCount])

  return (
    <section
      className={cn(
        "bg-card",
        full
          ? "fixed inset-0 z-40 flex flex-col"
          : "overflow-hidden rounded-lg border",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2">
        <ConnectionStatus live={live} online={online} />
        <div className="flex flex-wrap items-center gap-2">
          {!ready && !muted && (
            <span className="text-xs text-warning-text">
              Cliquez dans la page pour autoriser le son
            </span>
          )}
          <Button
            variant="ghost"
            size="sm"
            aria-pressed={muted}
            onClick={() => setMuted((value) => !value)}
          >
            {muted ? <VolumeX /> : <Volume2 />}
            {muted ? "Son coupé" : "Son activé"}
          </Button>
          {full && (
            <Button
              variant="outline"
              size="sm"
              aria-expanded={panelOpen}
              onClick={() => setPanelOpen((value) => !value)}
            >
              <List />
              {panelOpen ? "Masquer la liste" : `Liste (${alerts.length})`}
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={full ? exit : enter}>
            {full ? <Minimize /> : <Maximize />}
            {full ? "Quitter le plein écran" : "Plein écran"}
          </Button>
        </div>
      </div>
      <div
        className={
          full
            ? "relative min-h-0 flex-1"
            : "grid lg:h-[calc(100svh-15rem)] lg:min-h-[420px] lg:grid-cols-[minmax(0,1fr)_360px]"
        }
      >
        <AlertsMap
          alerts={alerts}
          selectedId={selectedId}
          onSelect={setSelectedId}
          className={full ? "h-full" : "h-[45svh] lg:h-full"}
        />
        <div
          className={cn(
            "overflow-y-auto",
            full
              ? "absolute inset-x-3 bottom-8 max-h-[50%] rounded-lg border bg-card sm:top-3 sm:bottom-auto sm:left-auto sm:max-h-[calc(100%-2.75rem)] sm:w-[360px]"
              : "min-h-0 border-t lg:border-t-0 lg:border-l",
            full && !panelOpen && "hidden",
          )}
        >
          <h2 className="border-b px-4 py-3 text-sm font-semibold">
            À traiter{" "}
            <span className="font-normal text-muted-foreground" data-numeric>
              ({alerts.length})
            </span>
          </h2>
          {alerts.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Siren />
                </EmptyMedia>
                <EmptyTitle>Aucune alerte à traiter</EmptyTitle>
                <EmptyDescription>
                  Une nouvelle alerte apparaît ici et sur la carte dès que le
                  client la déclenche.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <ul className="divide-y">
              {alerts.map((alert) => (
                <AlertCard
                  key={alert.id}
                  alert={alert}
                  selected={alert.id === selectedId}
                  writable={writable}
                  onSelect={setSelectedId}
                  onDone={refresh}
                />
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}
