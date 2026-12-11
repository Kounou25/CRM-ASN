import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"

/** Photo de l'employé ou ses initiales. */
export function PersonAvatar({ person, url, className }) {
  const initials =
    `${person.first_name?.[0] ?? ""}${person.last_name?.[0] ?? ""}`.toUpperCase()
  return (
    <Avatar className={cn("size-8", className)}>
      {url && <AvatarImage src={url} alt="" className="object-cover" />}
      <AvatarFallback className="text-xs font-medium">
        {initials}
      </AvatarFallback>
    </Avatar>
  )
}
