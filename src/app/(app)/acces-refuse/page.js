import Link from "next/link"
import { ShieldX } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export const metadata = { title: "Accès refusé" }

export default function AccesRefusePage() {
  return (
    <Empty className="rounded-lg border bg-card">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <ShieldX />
        </EmptyMedia>
        <EmptyTitle>Accès refusé</EmptyTitle>
        <EmptyDescription>
          Votre rôle ne donne pas accès à cette page. Contactez un
          administrateur si vous pensez qu&apos;il s&apos;agit d&apos;une
          erreur.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild variant="outline">
          <Link href="/tableau-de-bord">Retour au tableau de bord</Link>
        </Button>
      </EmptyContent>
    </Empty>
  )
}
