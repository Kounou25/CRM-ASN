import Link from "next/link"
import { notFound } from "next/navigation"
import { Pencil } from "lucide-react"

import { BackLink } from "@/components/shared/back-link"
import {
  DetailGrid,
  Section,
  SectionEmpty,
} from "@/components/shared/detail-grid"
import { StatusBadge } from "@/components/shared/status-badge"
import { StatusToggle } from "@/components/shared/status-toggle"
import { canWrite } from "@/config/permissions"
import { requireModule } from "@/lib/auth"
import { employeeOptions } from "@/lib/data/employees"
import { availableEmployees, getTeam } from "@/lib/data/teams"
import { formatDate } from "@/lib/format"
import { setTeamStatus } from "../actions"
import { TeamSheet } from "../team-form"
import { TeamMembers } from "./members"

export const metadata = { title: "Fiche équipe" }

export default async function TeamPage({ params }) {
  const user = await requireModule("/equipes")
  const { id } = await params
  const writable = canWrite(user.role, "/equipes")
  const [team, candidates, leaders] = await Promise.all([
    getTeam(id),
    writable ? availableEmployees() : [],
    writable ? employeeOptions() : [],
  ])
  if (!team) notFound()

  return (
    <div className="flex flex-col gap-4">
      <BackLink href="/equipes">Équipes</BackLink>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-lg font-semibold tracking-tight">{team.name}</h1>
          <StatusBadge status={team.status} />
        </div>
        {writable && (
          <div className="flex flex-wrap gap-2">
            <StatusToggle
              status={team.status}
              noun="cette équipe"
              activate={setTeamStatus.bind(null, team.id, "actif")}
              deactivate={setTeamStatus.bind(null, team.id, "inactif")}
              deactivateHint="Ses membres seront libérés et elle ne pourra plus servir aux nouvelles affectations."
            />
            <TeamSheet
              team={team}
              leaders={leaders}
              label="Modifier"
              icon={<Pencil />}
            />
          </div>
        )}
      </div>
      <Section title="Informations">
        <DetailGrid
          items={[
            {
              label: "Responsable",
              value: team.leader && (
                <Link
                  href={`/personnel/${team.leader.id}`}
                  className="text-primary hover:underline"
                >
                  {team.leader.first_name} {team.leader.last_name}
                </Link>
              ),
            },
            { label: "Créée le", value: formatDate(team.created_at) },
            { label: "Description", value: team.description, wide: true },
          ]}
        />
      </Section>
      <TeamMembers team={team} candidates={candidates} writable={writable} />
      <Section title="Anciens membres" flush>
        {team.former.length === 0 ? (
          <SectionEmpty>Aucun ancien membre.</SectionEmpty>
        ) : (
          <ul className="divide-y">
            {team.former.map((m) => (
              <li
                key={m.id}
                className="flex justify-between gap-2 px-4 py-2.5 text-sm"
              >
                <Link
                  href={`/personnel/${m.employee.id}`}
                  className="hover:underline"
                >
                  {m.employee.last_name} {m.employee.first_name}
                </Link>
                <span className="text-muted-foreground" data-numeric>
                  {formatDate(m.joined_on)} au {formatDate(m.left_on)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  )
}
