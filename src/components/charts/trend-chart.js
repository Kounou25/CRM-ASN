"use client"

import { useEffect, useRef, useState } from "react"

import { formatAmount, formatNumber } from "@/lib/format"
import { cn } from "@/lib/utils"

/**
 * Courbe ou histogramme mensuel en SVG, avec info-bulle au survol.
 * series : [{ name, color, values }] (une valeur par mois, null = pas de donnée)
 * unit : "count" | "percent" | "amount"
 */

const compact = new Intl.NumberFormat("fr-FR", {
  notation: "compact",
  maximumFractionDigits: 1,
})

function formatValue(value, unit) {
  if (value === null || value === undefined) return "—"
  if (unit === "percent") return `${value} %`
  if (unit === "amount") return formatAmount(value)
  return formatNumber(value, 0)
}

function formatTick(value, unit) {
  if (unit === "percent") return `${value} %`
  if (unit === "amount") return value === 0 ? "0" : compact.format(value)
  return formatNumber(value, 0)
}

/** Échelle « ronde » : 4 graduations au plus. */
function scale(max, unit) {
  if (unit === "percent") return { top: 100, ticks: [0, 25, 50, 75, 100] }
  if (max <= 0) return { top: 4, ticks: [0, 1, 2, 3, 4] }
  const raw = max / 4
  const power = 10 ** Math.floor(Math.log10(raw))
  const step =
    [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? 10 * power
  const step2 = unit === "count" ? Math.max(1, Math.ceil(step)) : step
  const top = Math.ceil(max / step2) * step2
  const ticks = []
  for (let t = 0; t <= top + step2 / 2; t += step2) ticks.push(t)
  return { top, ticks }
}

function useWidth() {
  const ref = useRef(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.floor(entry.contentRect.width)),
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return [ref, width]
}

/** Barre aux coins supérieurs arrondis, posée sur l'axe. */
function barPath(x, y, w, h) {
  const r = Math.min(4, w / 2, h)
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`
}

export function TrendChart({
  kind = "line",
  categories,
  series,
  unit = "count",
  height = 220,
  label,
}) {
  const [ref, width] = useWidth()
  const [hover, setHover] = useState(null)

  const values = series.flatMap((s) => s.values).filter((v) => v !== null)
  const { top, ticks } = scale(Math.max(0, ...values), unit)
  const margin = {
    top: 12,
    right: kind === "line" ? 40 : 8,
    bottom: 24,
    left: unit === "amount" ? 44 : 36,
  }
  const plotW = Math.max(0, width - margin.left - margin.right)
  const plotH = height - margin.top - margin.bottom
  const band = categories.length ? plotW / categories.length : 0
  const xAt = (i) => margin.left + band * (i + 0.5)
  const yAt = (v) => margin.top + plotH - (v / top) * plotH
  const labelEvery = band < 34 ? 2 : 1

  function onMove(event) {
    const box = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - box.left - margin.left
    const index = Math.floor(x / band)
    setHover(index >= 0 && index < categories.length ? index : null)
  }

  const tooltipLeft =
    hover === null ? 0 : Math.min(Math.max(xAt(hover), 70), width - 70)

  return (
    <figure className="flex flex-col gap-2">
      {series.length > 1 && (
        <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {series.map((s) => (
            <span key={s.name} className="flex items-center gap-1.5">
              <span
                aria-hidden
                className="h-0.5 w-3 rounded-full"
                style={{ background: s.color, height: kind === "bar" ? 8 : 2 }}
              />
              {s.name}
            </span>
          ))}
        </figcaption>
      )}
      <div ref={ref} className="relative" style={{ height }}>
        {width > 0 && (
          <svg
            width={width}
            height={height}
            role="img"
            aria-label={label}
            className="overflow-visible"
          >
            {/* Grille et axe vertical, discrets. */}
            {ticks.map((t) => (
              <g key={t}>
                <line
                  x1={margin.left}
                  x2={width - margin.right}
                  y1={yAt(t)}
                  y2={yAt(t)}
                  className={t === 0 ? "stroke-border" : "stroke-border/60"}
                  strokeDasharray={t === 0 ? undefined : "2 3"}
                />
                <text
                  x={margin.left - 6}
                  y={yAt(t)}
                  dy="0.32em"
                  textAnchor="end"
                  className="fill-muted-foreground text-[10px]"
                  data-numeric
                >
                  {formatTick(t, unit)}
                </text>
              </g>
            ))}
            {categories.map((c, i) =>
              i % labelEvery === (categories.length - 1) % labelEvery ? (
                <text
                  key={c.key}
                  x={xAt(i)}
                  y={height - 6}
                  textAnchor="middle"
                  className={cn(
                    "text-[10px]",
                    hover === i
                      ? "fill-foreground font-medium"
                      : "fill-muted-foreground",
                  )}
                >
                  {c.label}
                </text>
              ) : null,
            )}

            {kind === "bar" &&
              series.map((s) =>
                s.values.map((v, i) => {
                  if (!v) return null
                  const w = Math.min(28, Math.max(4, band - 6))
                  const y = yAt(v)
                  return (
                    <path
                      key={`${s.name}-${i}`}
                      d={barPath(xAt(i) - w / 2, y, w, margin.top + plotH - y)}
                      fill={s.color}
                      opacity={hover === null || hover === i ? 1 : 0.45}
                    />
                  )
                }),
              )}

            {kind === "line" &&
              series.map((s) => {
                // Une donnée manquante interrompt la courbe.
                const segments = []
                let current = []
                s.values.forEach((v, i) => {
                  if (v === null) {
                    if (current.length) segments.push(current)
                    current = []
                  } else current.push([xAt(i), yAt(v)])
                })
                if (current.length) segments.push(current)
                const lastIndex = s.values.findLastIndex((v) => v !== null)
                return (
                  <g key={s.name}>
                    {segments.map((points, k) =>
                      points.length === 1 ? (
                        <circle
                          key={k}
                          cx={points[0][0]}
                          cy={points[0][1]}
                          r={3}
                          fill={s.color}
                        />
                      ) : (
                        <path
                          key={k}
                          d={`M${points.map((p) => p.join(",")).join("L")}`}
                          fill="none"
                          stroke={s.color}
                          strokeWidth={2}
                          strokeLinejoin="round"
                          strokeLinecap="round"
                        />
                      ),
                    )}
                    {lastIndex >= 0 && (
                      <text
                        x={xAt(lastIndex) + 8}
                        y={yAt(s.values[lastIndex])}
                        dy="0.32em"
                        className="fill-foreground text-[10px] font-medium"
                        data-numeric
                      >
                        {formatTick(s.values[lastIndex], unit)}
                      </text>
                    )}
                  </g>
                )
              })}

            {kind === "line" && hover !== null && (
              <g>
                <line
                  x1={xAt(hover)}
                  x2={xAt(hover)}
                  y1={margin.top}
                  y2={margin.top + plotH}
                  className="stroke-muted-foreground/50"
                />
                {series.map((s) =>
                  s.values[hover] === null ? null : (
                    <circle
                      key={s.name}
                      cx={xAt(hover)}
                      cy={yAt(s.values[hover])}
                      r={4}
                      fill={s.color}
                      className="stroke-card"
                      strokeWidth={2}
                    />
                  ),
                )}
              </g>
            )}

            {/* Zone de survol plus large que les marques. */}
            <rect
              x={margin.left}
              y={0}
              width={plotW}
              height={margin.top + plotH}
              fill="transparent"
              onPointerMove={onMove}
              onPointerLeave={() => setHover(null)}
            />
          </svg>
        )}

        {hover !== null && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 z-10 min-w-32 -translate-x-1/2 rounded-md border bg-popover px-2.5 py-1.5 text-xs shadow-md"
            style={{ left: tooltipLeft }}
          >
            <p className="mb-1 font-medium first-letter:uppercase">
              {categories[hover].title}
            </p>
            {series.map((s) => (
              <p key={s.name} className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="size-2 rounded-full"
                  style={{ background: s.color }}
                />
                <span className="text-muted-foreground">{s.name}</span>
                <span className="ml-auto font-medium" data-numeric>
                  {formatValue(s.values[hover], unit)}
                </span>
              </p>
            ))}
          </div>
        )}
      </div>

      {/* Données du graphique pour les lecteurs d'écran. */}
      <table className="sr-only">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th>Mois</th>
            {series.map((s) => (
              <th key={s.name}>{s.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {categories.map((c, i) => (
            <tr key={c.key}>
              <th>{c.title}</th>
              {series.map((s) => (
                <td key={s.name}>{formatValue(s.values[i], unit)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
