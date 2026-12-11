"use client"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

/**
 * Liste déroulante de formulaire (valeur envoyée via `name`).
 * `allowEmpty` ajoute une option « Aucun(e) » pour les champs facultatifs.
 */
export function SelectField({
  id,
  name,
  options,
  defaultValue,
  placeholder = "Sélectionner",
  allowEmpty,
  emptyLabel = "Aucun",
  invalid,
  disabled,
  onValueChange,
  value,
}) {
  return (
    <Select
      name={name}
      defaultValue={
        value === undefined
          ? (defaultValue ?? (allowEmpty ? "none" : undefined))
          : undefined
      }
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
    >
      <SelectTrigger
        id={id}
        className="w-full"
        aria-invalid={invalid || undefined}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {allowEmpty && <SelectItem value="none">{emptyLabel}</SelectItem>}
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
