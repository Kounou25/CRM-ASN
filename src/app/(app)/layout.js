import { Suspense } from "react"

import { AppHeader } from "@/components/layout/app-header"
import { AppSidebar } from "@/components/layout/app-sidebar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Skeleton } from "@/components/ui/skeleton"
import { requireUser } from "@/lib/auth"
import { getCompanySettings } from "@/lib/data/settings"

/** Coquille affichée pendant la vérification de la session. */
function ShellFallback() {
  return (
    <div className="flex min-h-svh">
      <div className="hidden w-64 shrink-0 border-r bg-sidebar md:block" />
      <div className="flex flex-1 flex-col">
        <div className="h-14 border-b bg-card" />
        <div className="space-y-3 p-4 md:p-6">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    </div>
  )
}

async function AuthenticatedShell({ children }) {
  const user = await requireUser()
  const company = await getCompanySettings().catch(() => null)

  return (
    <SidebarProvider>
      <AppSidebar
        role={user.role}
        company={company && { name: company.name, logoUrl: company.logoUrl }}
      />
      <SidebarInset className="min-w-0">
        <AppHeader user={user} />
        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 md:p-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}

export default function AppLayout({ children }) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  )
}
