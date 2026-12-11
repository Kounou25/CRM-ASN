"use client"

import { useState } from "react"
import Link from "next/link"
import { Crown, MoreHorizontal, Plus, UserMinus } from "lucide-react"

import { ConfirmAction } from "@/components/shared/confirm-action"
import { Section, SectionEmpty } from "@/components/shared/detail-grid"
import { FormField } from "@/components/shared/form-field"
import { SelectField } from "@/components/shared/select-field"
import { useEntityForm } from "@/components/shared/use-entity-form"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { JOB_FUNCTIONS } from "@/config/labels"
import { formatDate } from "@/lib/format"
import { memberSchema } from "@/lib/validation/teams"
import { addTeamMember, removeTeamMember, setTeamLeader } from "../actions"

function AddMemberDialog({ teamId, candidates }) {
  const [open, setOpen] = useState(false)
  const { errors, isPending, onSubmit } = useEntityForm({
    action: addTeamMember.bind(null, teamId),
    schema: memberSchema,
    onSuccess: () => setOpen(false),
  })
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus />
          Ajouter un membre
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ajouter un membre</DialogTitle>
          <DialogDescription>
            Employés actifs qui ne font partie d&apos;aucune équipe.
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={onSubmit} className="grid gap-4">
          <FormField
            id="employee_id"
            label="Employé"
            required
            error={errors.employee_id}
          >
            <SelectField
              id="employee_id"
              name="employee_id"
              options={candidates}
              placeholder={
                candidates.length
                  ? "Sélectionner un employé"
                  : "Aucun employé disponible"
              }
              invalid={!!errors.employee_id}
            />
          </FormField>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              loading={isPending}
              disabled={candidates.length === 0}
            >
              {isPending ? "Ajout..." : "Ajouter"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function TeamMembers({ team, candidates, writable }) {
  const canEdit = writable && team.status === "actif"
  return (
    <Section
      title="Membres"
      description={`${team.members.length} ${team.members.length > 1 ? "membres actifs" : "membre actif"}`}
      actions={
        canEdit && <AddMemberDialog teamId={team.id} candidates={candidates} />
      }
      flush
    >
      {team.members.length === 0 ? (
        <SectionEmpty>Aucun membre dans cette équipe.</SectionEmpty>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employé</TableHead>
              <TableHead className="hidden sm:table-cell">Fonction</TableHead>
              <TableHead className="hidden md:table-cell">Téléphone</TableHead>
              <TableHead className="hidden md:table-cell">
                Membre depuis
              </TableHead>
              {canEdit && (
                <TableHead className="w-12">
                  <span className="sr-only">Actions</span>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {team.members.map((m) => {
              const isLeader = team.leader_id === m.employee.id
              return (
                <TableRow key={m.id}>
                  <TableCell>
                    <span className="flex items-center gap-2">
                      <Link
                        href={`/personnel/${m.employee.id}`}
                        className="font-medium hover:underline"
                      >
                        {m.employee.last_name} {m.employee.first_name}
                      </Link>
                      {isLeader && <Badge>Responsable</Badge>}
                    </span>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {JOB_FUNCTIONS[m.employee.job_function]}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {m.employee.phone ?? "—"}
                  </TableCell>
                  <TableCell className="hidden md:table-cell" data-numeric>
                    {formatDate(m.joined_on)}
                  </TableCell>
                  {canEdit && (
                    <TableCell>
                      <DropdownMenu modal={false}>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Actions"
                          >
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52">
                          {!isLeader && (
                            <ConfirmAction
                              title="Nommer responsable ?"
                              description={`${m.employee.first_name} ${m.employee.last_name} deviendra responsable de l'équipe.`}
                              confirmLabel="Nommer"
                              action={setTeamLeader.bind(
                                null,
                                team.id,
                                m.employee.id,
                              )}
                              trigger={
                                <DropdownMenuItem
                                  onSelect={(e) => e.preventDefault()}
                                >
                                  <Crown />
                                  Nommer responsable
                                </DropdownMenuItem>
                              }
                            />
                          )}
                          <ConfirmAction
                            title="Retirer ce membre ?"
                            description="Il quittera l'équipe aujourd'hui. L'historique est conservé."
                            confirmLabel="Retirer"
                            destructive
                            action={removeTeamMember.bind(null, team.id, m.id)}
                            trigger={
                              <DropdownMenuItem
                                variant="destructive"
                                onSelect={(e) => e.preventDefault()}
                              >
                                <UserMinus />
                                Retirer de l&apos;équipe
                              </DropdownMenuItem>
                            }
                          />
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  )}
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}
    </Section>
  )
}
