import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ListPagination } from "@/components/shared/list-pagination"
import { SortableHead } from "@/components/shared/sortable-head"
import { cn } from "@/lib/utils"

/**
 * Tableau de gestion : en-têtes (triables si `sort` est fourni), lignes,
 * état vide et pied de liste avec pagination.
 * `columns` : [{ key, label, className, sort }]
 */
export function DataTableShell({
  columns,
  rows = [],
  renderRow,
  empty,
  toolbar,
  total,
  page = 1,
  pageSize,
  defaultSort,
  className,
}) {
  const isEmpty = rows.length === 0

  return (
    <div className={cn("overflow-hidden rounded-lg border bg-card", className)}>
      {toolbar}
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead key={column.key} className={column.className}>
                {column.sort ? (
                  <SortableHead column={column.sort} defaultSort={defaultSort}>
                    {column.label}
                  </SortableHead>
                ) : (
                  column.label
                )}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {isEmpty ? (
            <TableRow className="hover:bg-transparent">
              <TableCell
                colSpan={columns.length}
                className="h-auto p-0 whitespace-normal"
              >
                <Empty className="border-0">
                  <EmptyHeader>
                    {empty?.icon && (
                      <EmptyMedia variant="icon">
                        <empty.icon />
                      </EmptyMedia>
                    )}
                    <EmptyTitle>{empty?.title ?? "Aucun élément"}</EmptyTitle>
                    {empty?.description && (
                      <EmptyDescription>{empty.description}</EmptyDescription>
                    )}
                  </EmptyHeader>
                </Empty>
              </TableCell>
            </TableRow>
          ) : (
            rows.map(renderRow)
          )}
        </TableBody>
      </Table>
      {pageSize ? (
        <ListPagination
          total={total ?? rows.length}
          page={page}
          pageSize={pageSize}
        />
      ) : (
        <div className="border-t px-3 py-2 text-xs text-muted-foreground">
          <span data-numeric>
            {rows.length} {rows.length > 1 ? "résultats" : "résultat"}
          </span>
        </div>
      )}
    </div>
  )
}
