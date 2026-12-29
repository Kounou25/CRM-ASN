import {
  Building2,
  ClipboardList,
  CalendarDays,
  FileText,
  Inbox,
  LayoutDashboard,
  Mail,
  MapPin,
  Settings,
  Siren,
  TriangleAlert,
  UserCog,
  Users,
  UsersRound,
} from "lucide-react"

/**
 * Structure de navigation de l'application.
 * Source unique utilisée par la sidebar, le fil d'Ariane et les titres de page.
 */
export const navigation = [
  {
    label: "Général",
    items: [
      {
        title: "Tableau de bord",
        href: "/tableau-de-bord",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: "Gestion",
    items: [
      { title: "Personnel", href: "/personnel", icon: Users },
      { title: "Clients", href: "/clients", icon: Building2 },
      { title: "Sites", href: "/sites", icon: MapPin },
      { title: "Équipes", href: "/equipes", icon: UsersRound },
      { title: "Affectations", href: "/affectations", icon: CalendarDays },
    ],
  },
  {
    label: "Opérations",
    items: [
      { title: "Alertes", href: "/alertes", icon: Siren },
      {
        title: "Rapports de contrôle",
        href: "/rapports-controle",
        icon: ClipboardList,
      },
      { title: "Incidents", href: "/incidents", icon: TriangleAlert },
    ],
  },
  {
    label: "Documents",
    items: [
      { title: "Devis", href: "/devis", icon: FileText },
      { title: "Courriers", href: "/courriers", icon: Mail },
    ],
  },
  {
    label: "Communication",
    items: [{ title: "Messagerie", href: "/mails", icon: Inbox }],
  },
  {
    label: "Administration",
    items: [
      { title: "Utilisateurs et accès", href: "/utilisateurs", icon: UserCog },
      {
        title: "Paramètres de l'entreprise",
        href: "/parametres",
        icon: Settings,
      },
    ],
  },
]

/** Pages hors menu principal. */
const extraRoutes = [
  {
    section: { label: "Référence" },
    item: { title: "Système de design", href: "/design-system" },
  },
]

/** Retrouve la section et l'élément de navigation correspondant à un chemin. */
export function findNavigationEntry(pathname) {
  for (const section of navigation) {
    for (const item of section.items) {
      if (pathname === item.href || pathname.startsWith(`${item.href}/`)) {
        return { section, item }
      }
    }
  }
  return extraRoutes.find(({ item }) => pathname.startsWith(item.href)) ?? null
}
