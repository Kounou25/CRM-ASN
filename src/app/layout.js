import { GeistSans } from "geist/font/sans"

import { NavigationProgress } from "@/components/layout/navigation-progress"
import { ThemeProvider } from "@/components/layout/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import "./globals.css"

export const metadata = {
  title: {
    default: "Africa Security",
    template: "%s · Africa Security",
  },
  applicationName: "Africa Security",
  description: "Gestion du personnel, des sites et des opérations de sécurité.",
}

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7f9" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
}

export default function RootLayout({ children }) {
  return (
    // suppressHydrationWarning : next-themes ajoute la classe du thème avant l'hydratation.
    <html lang="fr" className={GeistSans.variable} suppressHydrationWarning>
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
          storageKey="asn-theme"
        >
          <NavigationProgress />
          {children}
          <Toaster position="bottom-right" />
        </ThemeProvider>
      </body>
    </html>
  )
}
