"use client"

import { Fragment } from "react"
import { usePathname } from "next/navigation"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { UserMenu } from "@/components/layout/user-menu"
import { findNavigationEntry } from "@/config/navigation"

export function AppHeader({ user }) {
  const pathname = usePathname()
  const entry = findNavigationEntry(pathname)
  const crumbs = entry ? [entry.section.label, entry.item.title] : []

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-card px-3 md:px-4">
      <SidebarTrigger
        className="-ml-1"
        aria-label="Afficher ou masquer le menu"
      />
      <Separator
        orientation="vertical"
        className="mr-1 data-[orientation=vertical]:h-4"
      />
      <Breadcrumb className="min-w-0">
        <BreadcrumbList className="flex-nowrap">
          {crumbs.map((label, index) => {
            const isLast = index === crumbs.length - 1
            return (
              <Fragment key={label}>
                <BreadcrumbItem
                  className={isLast ? "min-w-0" : "hidden sm:inline-flex"}
                >
                  {isLast ? (
                    <BreadcrumbPage className="truncate font-medium">
                      {label}
                    </BreadcrumbPage>
                  ) : (
                    <span>{label}</span>
                  )}
                </BreadcrumbItem>
                {!isLast && <BreadcrumbSeparator className="hidden sm:block" />}
              </Fragment>
            )
          })}
        </BreadcrumbList>
      </Breadcrumb>
      <div className="ml-auto flex items-center gap-1">
        <ThemeToggle />
        <UserMenu user={user} />
      </div>
    </header>
  )
}
