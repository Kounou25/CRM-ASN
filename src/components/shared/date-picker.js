"use client"

import { useState } from "react"
import { format, parseISO } from "date-fns"
import { fr } from "date-fns/locale"
import { CalendarDays, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

/** Sélecteur de date (calendrier shadcn) ; envoie AAAA-MM-JJ via un champ caché. */
export function DatePicker({
  id,
  name,
  defaultValue,
  placeholder = "JJ/MM/AAAA",
  invalid,
  clearable,
  onChange,
}) {
  const [value, setValue] = useState(defaultValue ?? "")
  const [open, setOpen] = useState(false)
  const selected = value ? parseISO(value) : undefined

  function choose(next) {
    setValue(next)
    onChange?.(next)
  }

  return (
    <div className="relative">
      <input type="hidden" name={name} value={value} />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            aria-invalid={invalid || undefined}
            className={cn(
              "w-full justify-start font-normal",
              !value && "text-placeholder",
            )}
          >
            <CalendarDays />
            {selected ? format(selected, "dd/MM/yyyy") : placeholder}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            locale={fr}
            captionLayout="dropdown"
            startMonth={new Date(1940, 0)}
            endMonth={new Date(new Date().getFullYear() + 5, 11)}
            selected={selected}
            defaultMonth={selected}
            onSelect={(date) => {
              choose(date ? format(date, "yyyy-MM-dd") : "")
              setOpen(false)
            }}
          />
        </PopoverContent>
      </Popover>
      {clearable && value && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="absolute top-1/2 right-1 -translate-y-1/2"
          onClick={() => choose("")}
          aria-label="Effacer la date"
        >
          <X />
        </Button>
      )}
    </div>
  )
}
