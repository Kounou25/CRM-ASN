/* eslint-disable @next/next/no-img-element */
import { cn } from "@/lib/utils"

export const APP_NAME = "Africa Security"

/**
 * Logo Africa Security : version claire et version pour le mode sombre.
 * `variant="mark"` : bouclier seul ; `variant="full"` : logo complet avec le nom.
 */
export function BrandLogo({ variant = "mark", className }) {
  const base = variant === "full" ? "/brand/logo" : "/brand/mark"
  return (
    <>
      <img
        src={`${base}.png`}
        alt={APP_NAME}
        className={cn("object-contain dark:hidden", className)}
      />
      <img
        src={`${base}-dark.png`}
        alt={APP_NAME}
        className={cn("hidden object-contain dark:block", className)}
      />
    </>
  )
}
