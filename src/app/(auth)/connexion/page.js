import { Suspense } from "react"
import { redirect } from "next/navigation"

import { BrandLogo } from "@/components/layout/brand-logo"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { getCurrentUser } from "@/lib/auth"
import { LoginForm } from "./login-form"

const NOTICES = {
  "compte-inactif": "Ce compte est désactivé. Contactez un administrateur.",
}

export const metadata = { title: "Connexion" }

async function LoginFormWithNotice({ searchParams }) {
  if (await getCurrentUser()) redirect("/tableau-de-bord")
  const { raison } = await searchParams
  return <LoginForm notice={NOTICES[raison]} />
}

export default function ConnexionPage({ searchParams }) {
  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center bg-background p-4">
      <div className="absolute top-3 right-3">
        <ThemeToggle />
      </div>
      <div className="flex w-full max-w-sm flex-col gap-6">
        <BrandLogo variant="full" className="mx-auto h-36 w-auto" />
        <div className="rounded-lg border bg-card p-6">
          <div className="mb-5 space-y-1">
            <h1 className="text-base font-semibold">Connexion</h1>
            <p className="text-sm text-muted-foreground">
              Accès réservé au personnel administratif.
            </p>
          </div>
          <Suspense fallback={<LoginForm />}>
            <LoginFormWithNotice searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
