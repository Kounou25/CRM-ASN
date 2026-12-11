"use client"

import { DatePicker } from "@/components/shared/date-picker"
import { useListNavigation } from "@/components/shared/list-toolbar"

/** Sélecteur de date synchronisé avec un paramètre de l'URL. */
export function DateParam({ param = "date", value, label }) {
  const { update } = useListNavigation()
  return (
    <div className="w-44" aria-label={label}>
      <DatePicker
        key={value}
        defaultValue={value}
        onChange={(next) => update({ [param]: next || null })}
      />
    </div>
  )
}
