"use server"

import { revalidatePath } from "next/cache"

import { actionError, parseForm, success } from "@/lib/actions"
import { requireRole } from "@/lib/auth"
import { todayLocal } from "@/lib/format"
import { createClient } from "@/lib/supabase/server"
import { memberSchema, teamSchema } from "@/lib/validation/teams"

const WRITERS = ["admin", "operations"]

function refresh(id) {
  revalidatePath("/equipes")
  if (id) revalidatePath(`/equipes/${id}`)
}

export async function createTeam(formData) {
  await requireRole(...WRITERS)
  const { data, error: invalid } = parseForm(teamSchema, formData)
  if (invalid) return invalid
  const supabase = await createClient()
  const { data: team, error } = await supabase
    .from("teams")
    .insert(data)
    .select("id")
    .single()
  if (error) return actionError(error, "L'équipe n'a pas pu être créée.")
  refresh()
  return success("Équipe créée.", { id: team.id })
}

export async function updateTeam(id, formData) {
  await requireRole(...WRITERS)
  const { data, error: invalid } = parseForm(teamSchema, formData)
  if (invalid) return invalid
  const supabase = await createClient()
  const { error } = await supabase.from("teams").update(data).eq("id", id)
  if (error) return actionError(error, "L'équipe n'a pas pu être modifiée.")
  refresh(id)
  return success("Équipe enregistrée.")
}

export async function setTeamStatus(id, status) {
  await requireRole(...WRITERS)
  if (!["actif", "inactif"].includes(status))
    return { ok: false, message: "Statut invalide." }
  const supabase = await createClient()
  const { error } = await supabase.from("teams").update({ status }).eq("id", id)
  if (error) return actionError(error, "Le statut n'a pas pu être modifié.")
  refresh(id)
  return success(
    status === "actif"
      ? "Équipe réactivée."
      : "Équipe désactivée. Ses membres ont été libérés.",
  )
}

export async function addTeamMember(teamId, formData) {
  await requireRole(...WRITERS)
  const { data, error: invalid } = parseForm(memberSchema, formData)
  if (invalid) return invalid
  const supabase = await createClient()
  const { error } = await supabase
    .from("team_members")
    .insert({ team_id: teamId, employee_id: data.employee_id })
  if (error) return actionError(error, "Le membre n'a pas pu être ajouté.")
  refresh(teamId)
  revalidatePath(`/personnel/${data.employee_id}`)
  return success("Membre ajouté.")
}

export async function removeTeamMember(teamId, memberId) {
  await requireRole(...WRITERS)
  const supabase = await createClient()
  const { data: member, error: readError } = await supabase
    .from("team_members")
    .select("joined_on, employee_id")
    .eq("id", memberId)
    .maybeSingle()
  if (readError || !member) return actionError(readError, "Membre introuvable.")
  const today = todayLocal()
  const { error } = await supabase
    .from("team_members")
    .update({ left_on: member.joined_on > today ? member.joined_on : today })
    .eq("id", memberId)
  if (error) return actionError(error, "Le membre n'a pas pu être retiré.")
  refresh(teamId)
  revalidatePath(`/personnel/${member.employee_id}`)
  return success("Membre retiré de l'équipe.")
}

export async function setTeamLeader(teamId, employeeId) {
  await requireRole(...WRITERS)
  const supabase = await createClient()
  const { error } = await supabase
    .from("teams")
    .update({ leader_id: employeeId })
    .eq("id", teamId)
  if (error) return actionError(error, "Le responsable n'a pas pu être changé.")
  refresh(teamId)
  return success("Responsable de l'équipe mis à jour.")
}
