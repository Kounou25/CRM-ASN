"use client"

import { DatePicker } from "@/components/shared/date-picker"
import { useListNavigation } from "@/components/shared/list-toolbar"

/** Filtre de période (du / au) synchronisé avec l'URL. */
export function PeriodFilter() {
  const { searchParams, update } = useListNavigation()
  const from = searchParams.get("du") ?? ""
  const to = searchParams.get("au") ?? ""
  return (
    <div className="grid grid-cols-2 gap-2 sm:flex">
      <div className="sm:w-40">
        <DatePicker
          key={`du-${from}`}
          defaultValue={from}
          placeholder="Du"
          clearable
          onChange={(v) => update({ du: v })}
        />
      </div>
      <div className="sm:w-40">
        <DatePicker
          key={`au-${to}`}
          defaultValue={to}
          placeholder="Au"
          clearable
          onChange={(v) => update({ au: v })}
        />
      </div>
    </div>
  )
}
