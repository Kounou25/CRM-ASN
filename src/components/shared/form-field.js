import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

/** Champ de formulaire : libellé, contrôle, aide et message d'erreur. */
export function FormField({
  id,
  label,
  error,
  hint,
  required,
  className,
  children,
}) {
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      {label && (
        <Label htmlFor={id}>
          {label}
          {required && <span className="text-destructive-text">*</span>}
        </Label>
      )}
      {children}
      {hint && !error && (
        <p className="text-xs text-muted-foreground">{hint}</p>
      )}
      {error && (
        <p
          id={id ? `${id}-error` : undefined}
          className="text-xs text-destructive-text"
        >
          {error}
        </p>
      )}
    </div>
  )
}
