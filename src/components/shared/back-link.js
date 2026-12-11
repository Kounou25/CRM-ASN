import Link from "next/link"
import { ArrowLeft } from "lucide-react"

/** Lien de retour vers la liste d'un module. */
export function BackLink({ href, children }) {
  return (
    <Link
      href={href}
      className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="size-4" />
      {children}
    </Link>
  )
}
