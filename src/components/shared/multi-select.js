"use client"

import { useState } from "react"
import { Check, ChevronsUpDown, X } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

/** Sélection multiple avec recherche ; envoie la liste en JSON via `name`. */
export function MultiSelect({
  id,
  name,
  options,
  defaultValue = [],
  placeholder = "Sélectionner",
  searchPlaceholder = "Rechercher",
  emptyLabel = "Aucun résultat.",
  invalid,
}) {
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState(defaultValue)
  const labels = Object.fromEntries(options.map((o) => [o.value, o.label]))

  function toggle(value) {
    setSelected((current) =>
      current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value],
    )
  }

  return (
    <div className="grid gap-2">
      <input type="hidden" name={name} value={JSON.stringify(selected)} />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-invalid={invalid || undefined}
            className={cn(
              "w-full justify-between font-normal",
              selected.length === 0 && "text-placeholder",
            )}
          >
            {selected.length === 0
              ? placeholder
              : `${selected.length} ${selected.length > 1 ? "sélectionnés" : "sélectionné"}`}
            <ChevronsUpDown className="opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-(--radix-popover-trigger-width) p-0"
          align="start"
        >
          <Command>
            <CommandInput placeholder={searchPlaceholder} />
            <CommandList>
              <CommandEmpty>{emptyLabel}</CommandEmpty>
              <CommandGroup>
                {options.map((option) => {
                  const isSelected = selected.includes(option.value)
                  return (
                    <CommandItem
                      key={option.value}
                      value={option.label}
                      onSelect={() => toggle(option.value)}
                    >
                      <Check
                        className={cn(
                          "size-4",
                          isSelected ? "opacity-100" : "opacity-0",
                        )}
                      />
                      {option.label}
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {selected.map((value) => (
            <Badge key={value} variant="secondary" className="gap-1 pr-0.5">
              {labels[value] ?? value}
              <button
                type="button"
                onClick={() => toggle(value)}
                className="rounded-sm p-0.5 hover:bg-muted"
                aria-label={`Retirer ${labels[value] ?? ""}`}
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}
