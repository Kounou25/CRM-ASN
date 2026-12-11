"use client"

import { useState } from "react"
import { FileText, Plus, Trash2 } from "lucide-react"

import { ConfirmAction } from "@/components/shared/confirm-action"
import { Section, SectionEmpty } from "@/components/shared/detail-grid"
import { FormField } from "@/components/shared/form-field"
import { useEntityForm } from "@/components/shared/use-entity-form"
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
import { Input } from "@/components/ui/input"
import { formatDate } from "@/lib/format"
import { documentSchema } from "@/lib/validation/employees"
import { addEmployeeDocument, deleteEmployeeDocument } from "../actions"

function formatSize(bytes) {
  if (!bytes) return ""
  return bytes > 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} Mo`
    : `${Math.ceil(bytes / 1024)} Ko`
}

function AddDocumentDialog({ employeeId }) {
  const [open, setOpen] = useState(false)
  const { errors, isPending, onSubmit } = useEntityForm({
    action: addEmployeeDocument.bind(null, employeeId),
    schema: documentSchema,
    onSuccess: () => setOpen(false),
  })

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus />
          Ajouter
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ajouter un document</DialogTitle>
          <DialogDescription>PDF ou image, 10 Mo maximum.</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={onSubmit} className="grid gap-4">
          <FormField id="title" label="Titre" required error={errors.title}>
            <Input id="title" name="title" placeholder="Ex. Pièce d'identité" />
          </FormField>
          <FormField id="doc_type" label="Type" error={errors.doc_type}>
            <Input
              id="doc_type"
              name="doc_type"
              placeholder="Ex. Identité, contrat, diplôme"
            />
          </FormField>
          <FormField id="file" label="Fichier" required error={errors.file}>
            <Input
              id="file"
              name="file"
              type="file"
              accept="application/pdf,image/png,image/jpeg,image/webp"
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
            <Button type="submit" loading={isPending}>
              {isPending ? "Envoi..." : "Ajouter"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function EmployeeDocuments({ employeeId, documents, writable }) {
  return (
    <Section
      title="Documents"
      actions={writable && <AddDocumentDialog employeeId={employeeId} />}
      flush
    >
      {documents.length === 0 ? (
        <SectionEmpty>Aucun document.</SectionEmpty>
      ) : (
        <ul className="divide-y">
          {documents.map((doc) => (
            <li key={doc.id} className="flex items-center gap-3 px-4 py-2.5">
              <FileText className="size-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                {doc.url ? (
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noreferrer"
                    className="truncate text-sm font-medium hover:underline"
                  >
                    {doc.title}
                  </a>
                ) : (
                  <span className="truncate text-sm font-medium">
                    {doc.title}
                  </span>
                )}
                <p className="text-xs text-muted-foreground">
                  {[
                    doc.doc_type,
                    formatSize(doc.file_size),
                    formatDate(doc.created_at),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              {writable && (
                <ConfirmAction
                  title="Supprimer ce document ?"
                  description="Le fichier sera supprimé définitivement."
                  confirmLabel="Supprimer"
                  destructive
                  action={deleteEmployeeDocument.bind(null, doc.id)}
                  trigger={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Supprimer le document"
                    >
                      <Trash2 />
                    </Button>
                  }
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}
