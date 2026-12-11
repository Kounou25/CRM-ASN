"use client"

import Link from "next/link"
import { Eye, MoreHorizontal } from "lucide-react"

import { ConfirmAction } from "@/components/shared/confirm-action"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

/**
 * Menu d'actions d'une ligne de tableau.
 * `items` : [{ label, icon, action, confirm: { title, description, confirmLabel, destructive } }]
 */
export function RowActions({
  viewHref,
  viewLabel = "Voir la fiche",
  items = [],
}) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Actions">
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {viewHref && (
          <DropdownMenuItem asChild>
            <Link href={viewHref}>
              <Eye />
              {viewLabel}
            </Link>
          </DropdownMenuItem>
        )}
        {viewHref && items.length > 0 && <DropdownMenuSeparator />}
        {items.map((item) => (
          <ConfirmAction
            key={item.label}
            title={item.confirm.title}
            description={item.confirm.description}
            confirmLabel={item.confirm.confirmLabel ?? item.label}
            destructive={item.confirm.destructive}
            action={item.action}
            trigger={
              <DropdownMenuItem
                variant={item.confirm.destructive ? "destructive" : "default"}
                onSelect={(event) => event.preventDefault()}
              >
                {item.icon}
                {item.label}
              </DropdownMenuItem>
            }
          />
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
