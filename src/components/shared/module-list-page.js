import { Plus } from "lucide-react"

import { DataTableShell } from "@/components/shared/data-table-shell"
import { ListToolbar } from "@/components/shared/list-toolbar"
import { PageHeader } from "@/components/shared/page-header"
import { PendingAction } from "@/components/shared/pending-action"

/**
 * Page de liste standard d'un module de gestion :
 * en-tête, action principale, recherche, filtres et tableau.
 */
export function ModuleListPage({
  title,
  description,
  createLabel,
  searchPlaceholder,
  filters,
  columns,
  empty,
  children,
}) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={title}
        description={description}
        actions={
          createLabel && (
            <PendingAction icon={<Plus />}>{createLabel}</PendingAction>
          )
        }
      />
      {children}
      <DataTableShell
        columns={columns}
        empty={empty}
        toolbar={
          <ListToolbar
            searchPlaceholder={searchPlaceholder}
            filters={filters}
          />
        }
      />
    </div>
  )
}
