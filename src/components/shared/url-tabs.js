"use client"

import { useListNavigation } from "@/components/shared/list-toolbar"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

/** Onglets de vue synchronisés avec un paramètre de l'URL. */
export function UrlTabs({ param = "vue", value, tabs }) {
  const { update } = useListNavigation()
  return (
    <Tabs
      value={value}
      onValueChange={(next) => update({ [param]: next, sort: null, dir: null })}
    >
      <TabsList className="max-w-full overflow-x-auto">
        {tabs.map((tab) => (
          <TabsTrigger key={tab.value} value={tab.value}>
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
