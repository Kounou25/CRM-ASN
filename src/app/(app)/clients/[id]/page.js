import Link from "next/link"
import { notFound } from "next/navigation"
import { Pencil, Plus } from "lucide-react"

import { BackLink } from "@/components/shared/back-link"
import {
  DetailGrid,
  Section,
  SectionEmpty,
} from "@/components/shared/detail-grid"
import { StatusBadge } from "@/components/shared/status-badge"
import { StatusToggle } from "@/components/shared/status-toggle"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { CLIENT_TYPES } from "@/config/labels"
import { canAccess, canWrite } from "@/config/permissions"
import { requireModule } from "@/lib/auth"
import { getClientAccount } from "@/lib/data/alerts"
import { getClientDetail } from "@/lib/data/clients"
import { clientQuotes } from "@/lib/data/quotes"
import { formatAmount, formatDate, formatTimeRange } from "@/lib/format"
import { setClientStatus } from "../actions"
import { ClientSheet } from "../client-form"
import { MobileAccount } from "./mobile-account"

export const metadata = { title: "Fiche client" }

export default async function ClientPage({ params }) {
  const user = await requireModule("/clients")
  const { id } = await params
  const client = await getClientDetail(id)
  if (!client) notFound()
  const writable = canWrite(user.role, "/clients")
  const showQuotes = canAccess(user.role, "/devis")
  const showAccount = canAccess(user.role, "/alertes")
  const [quotes, account] = await Promise.all([
    showQuotes ? clientQuotes(id) : [],
    showAccount ? getClientAccount(id) : undefined,
  ])

  return (
    <div className="flex flex-col gap-4">
      <BackLink href="/clients">Clients</BackLink>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-lg font-semibold tracking-tight">
              {client.name}
            </h1>
            <StatusBadge status={client.status} />
          </div>
          <p className="text-sm text-muted-foreground">
            {CLIENT_TYPES[client.client_type]}
          </p>
        </div>
        {writable && (
          <div className="flex flex-wrap gap-2">
            <StatusToggle
              status={client.status}
              noun="ce client"
              activate={setClientStatus.bind(null, client.id, "actif")}
              deactivate={setClientStatus.bind(null, client.id, "inactif")}
              deactivateHint="Impossible tant que le client a des sites actifs."
            />
            <ClientSheet client={client} label="Modifier" icon={<Pencil />} />
          </div>
        )}
      </div>

      <Section title="Informations">
        <DetailGrid
          items={[
            { label: "Contact principal", value: client.contact_name },
            { label: "Téléphone", value: client.phone },
            { label: "Email", value: client.email },
            { label: "Ville", value: client.city },
            { label: "Région", value: client.region },
            { label: "Adresse", value: client.address },
            { label: "Observations", value: client.notes, wide: true },
          ]}
        />
      </Section>

      {account !== undefined && (
        <MobileAccount
          client={{ id: client.id, name: client.name, email: client.email }}
          account={account}
          writable={user.role === "admin"}
        />
      )}

      <Section
        title="Sites"
        description={`${client.sites.length} ${client.sites.length > 1 ? "sites associés" : "site associé"}`}
        actions={
          writable &&
          client.status === "actif" && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/sites?nouveau=1&client=${client.id}`}>
                <Plus />
                Ajouter un site
              </Link>
            </Button>
          )
        }
        flush
      >
        {client.sites.length === 0 ? (
          <SectionEmpty>Aucun site pour ce client.</SectionEmpty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Site</TableHead>
                <TableHead className="hidden sm:table-cell">Ville</TableHead>
                <TableHead className="text-right">Effectif requis</TableHead>
                <TableHead>Statut</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {client.sites.map((site) => (
                <TableRow key={site.id}>
                  <TableCell>
                    <Link
                      href={`/sites/${site.id}`}
                      className="font-medium hover:underline"
                    >
                      {site.name}
                    </Link>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {site.city ?? "—"}
                  </TableCell>
                  <TableCell className="text-right" data-numeric>
                    {site.required_headcount}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={site.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>

      <Section
        title="Historique des prestations"
        description="50 dernières affectations sur les sites du client."
        flush
      >
        {client.assignments.length === 0 ? (
          <SectionEmpty>
            Aucune affectation sur les sites de ce client.
          </SectionEmpty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Agent</TableHead>
                <TableHead>Site</TableHead>
                <TableHead className="hidden md:table-cell">Période</TableHead>
                <TableHead className="hidden lg:table-cell">Horaires</TableHead>
                <TableHead>Statut</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {client.assignments.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>
                    <Link
                      href={`/personnel/${a.employee_id}`}
                      className="hover:underline"
                    >
                      {a.last_name} {a.first_name}
                    </Link>
                  </TableCell>
                  <TableCell>{a.site_name}</TableCell>
                  <TableCell className="hidden md:table-cell" data-numeric>
                    {formatDate(a.start_date)} au{" "}
                    {a.end_date ? formatDate(a.end_date) : "…"}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell" data-numeric>
                    {formatTimeRange(a.start_time, a.end_time)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={a.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>

      {showQuotes && (
        <Section
          title="Devis"
          description="20 derniers devis adressés à ce client."
          actions={
            <Button size="sm" variant="outline" asChild>
              <Link href={`/devis/nouveau?client=${client.id}`}>
                <Plus />
                Nouveau devis
              </Link>
            </Button>
          }
          flush
        >
          {quotes.length === 0 ? (
            <SectionEmpty>Aucun devis pour ce client.</SectionEmpty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Numéro</TableHead>
                  <TableHead className="hidden md:table-cell">Objet</TableHead>
                  <TableHead className="hidden sm:table-cell">Date</TableHead>
                  <TableHead className="text-right">Montant</TableHead>
                  <TableHead>Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {quotes.map((q) => (
                  <TableRow key={q.id}>
                    <TableCell>
                      <Link
                        href={`/devis/${q.id}`}
                        className="font-medium hover:underline"
                      >
                        {q.reference}
                      </Link>
                    </TableCell>
                    <TableCell className="hidden max-w-72 truncate md:table-cell">
                      {q.title}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {formatDate(q.issue_date)}
                    </TableCell>
                    <TableCell className="text-right" data-numeric>
                      {formatAmount(q.total)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={q.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Section>
      )}
    </div>
  )
}
