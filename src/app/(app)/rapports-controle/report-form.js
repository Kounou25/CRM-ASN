"use client"

import { useEffect, useState, useTransition } from "react"
import { useRouter } from "@/components/layout/navigation-progress"
import { LoaderCircle, Plus, RefreshCw, X } from "lucide-react"

import { FormField } from "@/components/shared/form-field"
import { SelectField } from "@/components/shared/select-field"
import { useEntityForm } from "@/components/shared/use-entity-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { PRESENCE } from "@/config/labels"
import { toLocalInputValue } from "@/lib/format"
import { reportSchema } from "@/lib/validation/reports"
import { createReport, loadExpectedAgents, updateReport } from "./actions"

const PRESENCE_ORDER = ["present", "en_retard", "absent"]

function fromExpected(row) {
  return {
    employee_id: row.employee_id,
    assignment_id: row.assignment_id,
    label: `${row.last_name} ${row.first_name} (${row.matricule})`,
    presence: "present",
    remark: "",
  }
}

export function ReportForm({ report, sites, employees }) {
  const router = useRouter()
  const isEdit = Boolean(report)
  const [siteId, setSiteId] = useState(report?.site_id ?? "")
  const [at, setAt] = useState(toLocalInputValue(report?.controlled_at))
  const [agents, setAgents] = useState(
    (report?.agents ?? []).map((a) => ({
      employee_id: a.employee_id,
      assignment_id: a.assignment_id,
      label: `${a.employee.last_name} ${a.employee.first_name} (${a.employee.matricule})`,
      presence: a.presence,
      remark: a.remark ?? "",
    })),
  )
  const [extra, setExtra] = useState("")
  const [isLoading, startLoading] = useTransition()
  const { errors, isPending, onSubmit } = useEntityForm({
    action: isEdit ? updateReport.bind(null, report.id) : createReport,
    schema: reportSchema,
    onSuccess: (result) => router.push(`/rapports-controle/${result.id}`),
  })

  function prefill() {
    startLoading(async () => {
      const rows = await loadExpectedAgents(siteId, at)
      setAgents(rows.map(fromExpected))
    })
  }

  // Préremplissage automatique à la création, dès que le site et l'heure sont connus.
  useEffect(() => {
    if (!isEdit && siteId && at) prefill()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteId, at])

  function updateAgent(employeeId, changes) {
    setAgents((list) =>
      list.map((a) =>
        a.employee_id === employeeId ? { ...a, ...changes } : a,
      ),
    )
  }

  function addExtra() {
    const employee = employees.find((e) => e.value === extra)
    if (!employee || agents.some((a) => a.employee_id === extra)) return
    setAgents((list) => [
      ...list,
      {
        employee_id: employee.value,
        assignment_id: null,
        label: employee.label,
        presence: "present",
        remark: "",
      },
    ])
    setExtra("")
  }

  const payload = JSON.stringify(
    agents.map(({ employee_id, assignment_id, presence, remark }) => ({
      employee_id,
      assignment_id,
      presence,
      remark: remark.trim() || null,
    })),
  )
  const available = employees.filter(
    (e) => !agents.some((a) => a.employee_id === e.value),
  )

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <input type="hidden" name="agents" value={payload} />
      <section className="grid gap-4 rounded-lg border bg-card p-4 sm:grid-cols-2 lg:grid-cols-3">
        <FormField
          id="site_id"
          label="Site contrôlé"
          required
          error={errors.site_id}
        >
          <SelectField
            id="site_id"
            name="site_id"
            options={sites}
            value={siteId}
            onValueChange={setSiteId}
            placeholder="Sélectionner un site"
            invalid={!!errors.site_id}
          />
        </FormField>
        <FormField
          id="controlled_at"
          label="Date et heure du contrôle"
          required
          error={errors.controlled_at}
        >
          <Input
            id="controlled_at"
            name="controlled_at"
            type="datetime-local"
            value={at}
            onChange={(e) => setAt(e.target.value)}
            aria-invalid={!!errors.controlled_at}
          />
        </FormField>
        <FormField
          id="controller_id"
          label="Superviseur ou contrôleur"
          required
          error={errors.controller_id}
        >
          <SelectField
            id="controller_id"
            name="controller_id"
            options={employees}
            defaultValue={report?.controller_id}
            placeholder="Sélectionner un employé"
            invalid={!!errors.controller_id}
          />
        </FormField>
      </section>

      <section className="rounded-lg border bg-card">
        <div className="flex flex-col gap-2 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold">Agents attendus</h2>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={prefill}
            disabled={!siteId || isLoading}
          >
            {isLoading ? (
              <LoaderCircle className="animate-spin" />
            ) : (
              <RefreshCw />
            )}
            Recharger depuis les affectations
          </Button>
        </div>
        {agents.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">
            {siteId
              ? "Aucun agent affecté à ce moment. Ajoutez les agents manuellement."
              : "Choisissez un site pour préremplir les agents."}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Agent</TableHead>
                <TableHead className="w-40">Présence</TableHead>
                <TableHead className="hidden md:table-cell">Remarque</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Retirer</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {agents.map((agent) => (
                <TableRow key={agent.employee_id}>
                  <TableCell className="font-medium whitespace-normal">
                    {agent.label}
                    {!agent.assignment_id && (
                      <span className="block text-xs font-normal text-muted-foreground">
                        Ajouté manuellement
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Select
                      value={agent.presence}
                      onValueChange={(presence) =>
                        updateAgent(agent.employee_id, { presence })
                      }
                    >
                      <SelectTrigger
                        size="sm"
                        className="w-full"
                        aria-label={`Présence de ${agent.label}`}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PRESENCE_ORDER.map((value) => (
                          <SelectItem key={value} value={value}>
                            {PRESENCE[value]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <Input
                      value={agent.remark}
                      onChange={(e) =>
                        updateAgent(agent.employee_id, {
                          remark: e.target.value,
                        })
                      }
                      placeholder="Facultatif"
                      className="h-8"
                      aria-label={`Remarque pour ${agent.label}`}
                    />
                  </TableCell>
                  <TableCell>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() =>
                        setAgents((list) =>
                          list.filter(
                            (a) => a.employee_id !== agent.employee_id,
                          ),
                        )
                      }
                      aria-label={`Retirer ${agent.label}`}
                    >
                      <X />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <div className="flex flex-col gap-2 border-t p-3 sm:flex-row">
          <div className="sm:w-80">
            <SelectField
              options={available}
              value={extra}
              onValueChange={setExtra}
              placeholder="Ajouter un agent non prévu"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={addExtra}
            disabled={!extra}
          >
            <Plus />
            Ajouter
          </Button>
        </div>
        {errors.agents && (
          <p className="px-4 pb-3 text-xs text-destructive-text">
            {errors.agents}
          </p>
        )}
      </section>

      <section className="grid gap-4 rounded-lg border bg-card p-4 sm:grid-cols-2">
        <FormField id="notes" label="Observations" error={errors.notes}>
          <Textarea
            id="notes"
            name="notes"
            rows={4}
            defaultValue={report?.notes ?? ""}
          />
        </FormField>
        <FormField
          id="photos"
          label="Photos"
          error={errors.photos}
          hint="Facultatives. Images de 5 Mo maximum, 10 par envoi."
        >
          <Input
            id="photos"
            name="photos"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
          />
        </FormField>
      </section>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Annuler
        </Button>
        <Button type="submit" loading={isPending}>
          {isPending
            ? "Enregistrement..."
            : isEdit
              ? "Enregistrer"
              : "Enregistrer le rapport"}
        </Button>
      </div>
    </form>
  )
}
