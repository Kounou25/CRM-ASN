"use client"

import { cloneElement } from "react"
import { useRouter } from "@/components/layout/navigation-progress"

/** Revient à la liste après la suppression du rapport. */
export function DeleteRedirect({ children }) {
  const router = useRouter()
  return cloneElement(children, {
    onDone: () => router.push("/rapports-controle"),
  })
}
