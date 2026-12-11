import { Badge } from "@/components/ui/badge"
import { statusVariants } from "@/config/statuses"

export function StatusBadge({ status, className }) {
  const config = statusVariants[status] ?? { label: status, variant: "neutral" }
  return (
    <Badge variant={config.variant} className={className}>
      {config.label}
    </Badge>
  )
}
