"use client"

import { useEffect, useRef, useState } from "react"
import "leaflet/dist/leaflet.css"

import { DEFAULT_MAP_VIEW } from "@/config/alerts"
import { cn } from "@/lib/utils"

const TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png"
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>'
const FOCUS_ZOOM = 16

/** Libellé au survol. textContent : le nom du client n'est jamais lu comme du HTML. */
function tooltip(alert) {
  const node = document.createElement("span")
  node.textContent = `${alert.client.name} (${alert.reference})`
  return node
}

/**
 * Carte OpenStreetMap des alertes. `selectedId` centre la carte sur l'alerte ;
 * `onSelect` est appelé au clic sur un repère.
 */
export function AlertsMap({ alerts, selectedId, onSelect, className }) {
  const container = useRef(null)
  const markers = useRef(new Map())
  const fitted = useRef(false)
  const select = useRef(onSelect)
  const [leaflet, setLeaflet] = useState(null)

  useEffect(() => {
    select.current = onSelect
  }, [onSelect])

  // Leaflet a besoin de `window` : chargé dans le navigateur uniquement.
  useEffect(() => {
    let map
    let observer
    let cancelled = false
    const known = markers.current
    import("leaflet").then(({ default: L }) => {
      if (cancelled) return
      map = L.map(container.current).setView(
        DEFAULT_MAP_VIEW.center,
        DEFAULT_MAP_VIEW.zoom,
      )
      L.tileLayer(TILES, { maxZoom: 19, attribution: ATTRIBUTION }).addTo(map)
      // Menu latéral replié, fenêtre redimensionnée : la carte suit son cadre.
      observer = new ResizeObserver(() => map.invalidateSize())
      observer.observe(container.current)
      setLeaflet({ L, map })
    })
    return () => {
      cancelled = true
      observer?.disconnect()
      map?.remove()
      known.clear()
      fitted.current = false
    }
  }, [])

  // Un repère par alerte, ajouté, mis à jour ou retiré sans recréer la carte.
  useEffect(() => {
    if (!leaflet) return
    const { L, map } = leaflet
    const known = markers.current
    const ids = new Set(alerts.map((a) => a.id))
    for (const [id, marker] of known) {
      if (ids.has(id)) continue
      marker.remove()
      known.delete(id)
    }
    for (const alert of alerts) {
      const icon = L.divIcon({
        className: "",
        iconSize: [24, 24],
        html: `<span class="alert-pin" data-status="${alert.status}" data-selected="${alert.id === selectedId}"></span>`,
      })
      let marker = known.get(alert.id)
      if (!marker) {
        marker = L.marker([alert.latitude, alert.longitude], {
          icon,
          alt: `${alert.reference}, ${alert.client.name}`,
          riseOnHover: true,
        })
          .bindTooltip(tooltip(alert), { direction: "top", offset: [0, -12] })
          .on("click", () => select.current?.(alert.id))
          .addTo(map)
        known.set(alert.id, marker)
      }
      marker.setIcon(icon)
      marker.setZIndexOffset(alert.status === "nouvelle" ? 1000 : 0)
    }
    // Premier affichage : toutes les alertes ouvertes sont visibles.
    if (!fitted.current) {
      fitted.current = true
      if (alerts.length > 0)
        map.fitBounds(
          L.latLngBounds(alerts.map((a) => [a.latitude, a.longitude])),
          { padding: [48, 48], maxZoom: FOCUS_ZOOM, animate: false },
        )
    }
  }, [leaflet, alerts, selectedId])

  // Recentrage seulement quand la sélection change, pas à chaque actualisation.
  useEffect(() => {
    const marker = selectedId && markers.current.get(selectedId)
    if (!leaflet || !marker) return
    const { map } = leaflet
    map.setView(marker.getLatLng(), Math.max(map.getZoom(), FOCUS_ZOOM))
  }, [leaflet, selectedId])

  return (
    // isolate : les calques de Leaflet restent sous l'en-tête et les dialogues.
    <div
      role="region"
      aria-label="Carte des alertes"
      className={cn("isolate bg-muted", className)}
    >
      {/* Classes fixes : Leaflet ajoute les siennes, React ne doit pas les écraser. */}
      <div ref={container} className="size-full" />
    </div>
  )
}
