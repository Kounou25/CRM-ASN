"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"
import { APP_NAME, BrandLogo } from "@/components/layout/brand-logo"
import { navigation } from "@/config/navigation"
import { canAccess } from "@/config/permissions"

export function AppSidebar({ role, company, ...props }) {
  const pathname = usePathname()
  const { isMobile, setOpenMobile } = useSidebar()

  // Sur mobile, le menu latéral se referme après chaque navigation.
  const closeOnMobile = () => {
    if (isMobile) setOpenMobile(false)
  }

  // Les modules sans accès sont masqués ; le serveur et le RLS les protègent.
  const sections = navigation
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => canAccess(role, item.href)),
    }))
    .filter((section) => section.items.length > 0)

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader className="h-14 justify-center border-b border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild className="hover:bg-transparent">
              <Link href="/tableau-de-bord" onClick={closeOnMobile}>
                {company?.logoUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={company.logoUrl}
                    alt=""
                    className="size-7 shrink-0 object-contain"
                  />
                ) : (
                  <BrandLogo className="size-7 shrink-0" />
                )}
                <span className="flex flex-col leading-tight">
                  <span className="truncate text-sm font-semibold text-foreground">
                    {APP_NAME}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Administration
                  </span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="gap-0 py-2">
        {sections.map((section) => (
          <SidebarGroup key={section.label} className="py-1">
            <SidebarGroupLabel className="h-7 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              {section.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {section.items.map((item) => {
                  const isActive =
                    pathname === item.href ||
                    pathname.startsWith(`${item.href}/`)
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={item.title}
                      >
                        <Link href={item.href} onClick={closeOnMobile}>
                          <item.icon />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  )
}
