import { Eye, MoreHorizontal, Pencil, Plus, Search, Trash2 } from "lucide-react"

import { PageHeader } from "@/components/shared/page-header"
import { StatusBadge } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { requireModule } from "@/lib/auth"

export const metadata = { title: "Système de design" }

const swatches = [
  { name: "primary", label: "Bleu principal", className: "bg-primary" },
  {
    name: "primary-hover",
    label: "Bleu foncé (survol)",
    className: "bg-primary-hover",
  },
  {
    name: "primary-subtle",
    label: "Bleu clair (sélection)",
    className: "bg-primary-subtle",
  },
  { name: "background", label: "Fond", className: "bg-background" },
  { name: "card", label: "Surface", className: "bg-card" },
  { name: "muted", label: "Neutre", className: "bg-muted" },
  { name: "border", label: "Bordure", className: "bg-border" },
  { name: "success", label: "Succès / actif", className: "bg-success" },
  { name: "warning", label: "Avertissement", className: "bg-warning" },
  {
    name: "destructive",
    label: "Erreur / critique",
    className: "bg-destructive",
  },
]

// Lignes d'illustration du style des tableaux : ce ne sont pas des données de l'entreprise.
const sampleRows = [
  {
    id: "EX-001",
    name: "Exemple A",
    fonction: "Agent de sécurité",
    status: "actif",
  },
  {
    id: "EX-002",
    name: "Exemple B",
    fonction: "Chef de poste",
    status: "inactif",
  },
  {
    id: "EX-003",
    name: "Exemple C",
    fonction: "Contrôleur",
    status: "archive",
  },
]

function Block({ title, description, children }) {
  return (
    <section className="rounded-lg border bg-card">
      <div className="border-b px-4 py-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      <div className="p-4">{children}</div>
    </section>
  )
}

export default async function DesignSystemPage() {
  await requireModule("/design-system")

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Système de design"
        description="Référence interne des couleurs, typographies et composants. Basculez le thème pour vérifier les deux modes."
      />

      <Block
        title="Couleurs"
        description="Variables CSS définies dans globals.css pour les thèmes clair et sombre."
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {swatches.map((swatch) => (
            <div
              key={swatch.name}
              className="overflow-hidden rounded-md border"
            >
              <div className={`h-12 ${swatch.className}`} />
              <div className="px-2.5 py-2">
                <p className="text-xs font-medium">{swatch.label}</p>
                <p className="text-xs text-muted-foreground">--{swatch.name}</p>
              </div>
            </div>
          ))}
        </div>
      </Block>

      <Block
        title="Typographie"
        description="Geist uniquement, hiérarchie discrète."
      >
        <div className="space-y-3">
          <p className="text-lg font-semibold tracking-tight">
            Titre de page — 18 px, semi-gras
          </p>
          <p className="text-sm font-semibold">
            Titre de section — 14 px, semi-gras
          </p>
          <p className="text-sm">Texte courant — 14 px, normal</p>
          <p className="text-xs text-muted-foreground">
            Texte secondaire — 12 px, atténué
          </p>
          <p className="text-2xl font-semibold tracking-tight" data-numeric>
            1 234 567
          </p>
        </div>
      </Block>

      <Block title="Boutons">
        <div className="flex flex-wrap items-center gap-2">
          <Button>
            <Plus />
            Action principale
          </Button>
          <Button variant="outline">Secondaire</Button>
          <Button variant="secondary">Neutre</Button>
          <Button variant="ghost">Discret</Button>
          <Button variant="destructive">
            <Trash2 />
            Supprimer
          </Button>
          <Button variant="link">Lien</Button>
          <Button disabled>Désactivé</Button>
          <Button size="sm">Petit</Button>
          <Button variant="outline" size="icon" aria-label="Modifier">
            <Pencil />
          </Button>
        </div>
      </Block>

      <Block title="Champs de formulaire">
        <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="ds-nom">Nom</Label>
            <Input id="ds-nom" placeholder="Saisir un nom" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="ds-statut">Statut</Label>
            <Select>
              <SelectTrigger id="ds-statut" className="w-full">
                <SelectValue placeholder="Choisir un statut" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="actif">Actif</SelectItem>
                <SelectItem value="inactif">Inactif</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="ds-erreur">Champ en erreur</Label>
            <Input
              id="ds-erreur"
              aria-invalid
              defaultValue="valeur incorrecte"
            />
            <p className="text-xs text-destructive-text">
              Message d&apos;erreur explicite.
            </p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="ds-recherche">Recherche</Label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="ds-recherche"
                type="search"
                placeholder="Rechercher"
                className="pl-8"
              />
            </div>
          </div>
          <div className="grid gap-1.5 sm:col-span-2">
            <Label htmlFor="ds-obs">Observations</Label>
            <Textarea id="ds-obs" rows={3} />
          </div>
          <div className="flex items-center gap-2">
            <Checkbox id="ds-check" />
            <Label htmlFor="ds-check" className="font-normal">
              Case à cocher
            </Label>
          </div>
        </div>
      </Block>

      <Block
        title="Badges de statut"
        description="Couleurs sémantiques : vert, orange, rouge, gris, bleu."
      >
        <div className="flex flex-wrap gap-2">
          {[
            "actif",
            "inactif",
            "en_cours",
            "programmee",
            "terminee",
            "nouveau",
            "incident_en_cours",
            "resolu",
            "cloture",
            "faible",
            "moyen",
            "eleve",
            "critique",
            "present",
            "absent",
            "en_retard",
          ].map((status) => (
            <StatusBadge key={status} status={status} />
          ))}
          <Badge variant="solid">Bleu plein</Badge>
        </div>
      </Block>

      <Block
        title="Tableau de gestion"
        description="Lignes d'illustration uniquement, sans lien avec des données réelles."
      >
        <div className="overflow-hidden rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Matricule</TableHead>
                <TableHead>Nom</TableHead>
                <TableHead className="hidden sm:table-cell">Fonction</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sampleRows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="text-muted-foreground">
                    {row.id}
                  </TableCell>
                  <TableCell className="font-medium">{row.name}</TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {row.fonction}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={row.status} />
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Actions"
                        >
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem>
                          <Eye />
                          Consulter
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Pencil />
                          Modifier
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive">
                          <Trash2 />
                          Archiver
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Block>
    </div>
  )
}
