import "server-only"

import { cleanSearch } from "@/lib/list"
import { authenticate } from "@/server/auth"
import { dbError, json } from "@/server/http"

/**
 * Listes de référence pour l'application mobile : sites et employés actifs
 * (sélecteurs des formulaires incident et rapport de contrôle).
 * Lecture : rôles admin et operations (le RLS s'applique en plus).
 */
const READERS = ["admin", "operations"]
const LIMIT = 50

/** GET /api/sites?q= — sites actifs (50 max), triés par nom. */
export async function sites(request) {
  const { supabase } = await authenticate(request, { roles: READERS })
  const q = cleanSearch(request.nextUrl.searchParams.get("q"))
  let query = supabase
    .from("sites")
    .select("id, name, city, client:clients(id, name)")
    .eq("status", "actif")
  if (q) query = query.ilike("name", `%${q}%`)
  const { data, error } = await query.order("name").limit(LIMIT)
  if (error) throw dbError(error, "Les sites n'ont pas pu être chargés.")
  return json({ data })
}

/** GET /api/employes?q= — employés actifs (50 max), recherche par matricule ou nom. */
export async function employees(request) {
  const { supabase } = await authenticate(request, { roles: READERS })
  const q = cleanSearch(request.nextUrl.searchParams.get("q"))
  let query = supabase
    .from("employees")
    .select("id, matricule, first_name, last_name, job_function")
    .eq("status", "actif")
  if (q)
    query = query.or(
      `matricule.ilike.%${q}%,last_name.ilike.%${q}%,first_name.ilike.%${q}%`,
    )
  const { data, error } = await query.order("last_name").limit(LIMIT)
  if (error) throw dbError(error, "Les employés n'ont pas pu être chargés.")
  return json({ data })
}
