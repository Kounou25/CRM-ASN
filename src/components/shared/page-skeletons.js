import { Skeleton } from "@/components/ui/skeleton"

/**
 * Squelettes affichés pendant le chargement d'une page (fichiers loading.js).
 * Ils reprennent la forme de la page attendue pour éviter tout saut visuel.
 */

function Busy({ children }) {
  return (
    <div
      className="flex flex-col gap-4"
      aria-busy="true"
      aria-label="Chargement"
    >
      {children}
    </div>
  )
}

function Header({ actions = 1, back }) {
  return (
    <>
      {back && <Skeleton className="h-4 w-24" />}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <div className="hidden gap-2 sm:flex">
          {Array.from({ length: actions }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-28" />
          ))}
        </div>
      </div>
    </>
  )
}

function Card({ title = true, children, className }) {
  return (
    <div className={`rounded-lg border bg-card ${className ?? ""}`}>
      {title && (
        <div className="border-b px-4 py-3">
          <Skeleton className="h-4 w-32" />
        </div>
      )}
      {children}
    </div>
  )
}

function Rows({ count = 6 }) {
  return (
    <div className="divide-y">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-3 py-3">
          <Skeleton className="h-4 w-1/4" />
          <Skeleton className="h-4 w-1/5" />
          <Skeleton className="hidden h-4 w-1/6 md:block" />
          <Skeleton className="ml-auto h-4 w-16" />
        </div>
      ))}
    </div>
  )
}

function Fields({ count = 4, columns = 2 }) {
  return (
    <div className={`grid gap-4 p-4 ${columns === 2 ? "sm:grid-cols-2" : ""}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-8 w-full" />
        </div>
      ))}
    </div>
  )
}

/** Liste avec barre de recherche (pages principales des modules). */
export function ListSkeleton() {
  return (
    <Busy>
      <Header />
      <Card title={false}>
        <div className="border-b p-3">
          <Skeleton className="h-8 w-full max-w-xs" />
        </div>
        <Rows count={8} />
      </Card>
    </Busy>
  )
}

/** Fiche détaillée : en-tête, deux blocs d'informations, une section. */
export function DetailSkeleton() {
  return (
    <Busy>
      <Header back actions={2} />
      <div className="grid gap-4 lg:grid-cols-2">
        {[0, 1].map((i) => (
          <Card key={i}>
            <div className="grid gap-4 p-4 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, j) => (
                <div key={j} className="space-y-1.5">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-4 w-36" />
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
      <Card>
        <Rows count={4} />
      </Card>
    </Busy>
  )
}

/** Formulaire de création ou de modification. */
export function FormSkeleton() {
  return (
    <Busy>
      <Skeleton className="h-4 w-24" />
      <div className="space-y-2">
        <Skeleton className="h-5 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <Card>
        <Fields count={5} />
      </Card>
      <Card title={false}>
        <Fields count={4} />
      </Card>
      <div className="flex justify-end gap-2">
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-8 w-32" />
      </div>
    </Busy>
  )
}

/** Tableau de bord : indicateurs, points à traiter, activité. */
export function DashboardSkeleton() {
  return (
    <Busy>
      <Skeleton className="h-5 w-44" />
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-2 bg-card p-4">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-7 w-16" />
            <Skeleton className="h-3 w-36 max-w-full" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="space-y-3 rounded-lg border bg-card p-4">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-48 w-full" />
          </div>
        ))}
      </div>
    </Busy>
  )
}

/** Messagerie : dossiers à gauche, messages à droite. */
export function MailboxSkeleton() {
  return (
    <Busy>
      <Header actions={2} />
      <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
        <div className="flex gap-1 rounded-lg border bg-card p-2 lg:flex-col lg:self-start">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-7 w-28 lg:w-full" />
          ))}
        </div>
        <Card title={false}>
          <div className="border-b p-3">
            <Skeleton className="h-8 w-full max-w-xs" />
          </div>
          <div className="divide-y">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="space-y-2 px-4 py-3">
                <div className="flex justify-between gap-4">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-12" />
                </div>
                <Skeleton className="h-3.5 w-2/3" />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </Busy>
  )
}

/** Lecture d'un message. */
export function MessageSkeleton() {
  return (
    <Busy>
      <Skeleton className="h-4 w-24" />
      <div className="flex items-start justify-between gap-4">
        <Skeleton className="h-6 w-80 max-w-full" />
        <div className="hidden gap-2 sm:flex">
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-8 w-24" />
        </div>
      </div>
      <Card title={false}>
        <div className="space-y-2 border-b px-4 py-3">
          {[48, 64, 40].map((w) => (
            <Skeleton key={w} className="h-4" style={{ width: `${w}%` }} />
          ))}
        </div>
        <div className="space-y-2.5 p-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton
              key={i}
              className="h-3.5"
              style={{ width: `${90 - (i % 3) * 15}%` }}
            />
          ))}
        </div>
      </Card>
    </Busy>
  )
}
