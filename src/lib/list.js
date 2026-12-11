import "server-only"

export const PAGE_SIZE = 20

/**
 * Lit les paramètres de liste dans l'URL : recherche, page, tri, filtres.
 * `sortable` : colonnes autorisées au tri (protège contre les valeurs arbitraires).
 */
export function parseListParams(
  params,
  { sortable = [], defaultSort, filters = [] },
) {
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1)
  const sort = sortable.includes(params.sort) ? params.sort : defaultSort
  const ascending = params.dir ? params.dir !== "desc" : sort !== "created_at"
  const values = {}
  for (const name of filters) {
    if (params[name] && params[name] !== "all") values[name] = params[name]
  }
  return {
    q: cleanSearch(params.q),
    page,
    from: (page - 1) * PAGE_SIZE,
    to: page * PAGE_SIZE - 1,
    sort,
    ascending,
    filters: values,
  }
}

/** Neutralise les caractères réservés de la syntaxe de filtre PostgREST. */
export function cleanSearch(value) {
  return (value ?? "")
    .replace(/[%,()*\\:"]/g, " ")
    .trim()
    .slice(0, 80)
}

/** Crée des URL signées (1 h) pour une liste de chemins Storage. */
export async function signedUrls(supabase, bucket, paths) {
  const unique = [...new Set(paths.filter(Boolean))]
  if (unique.length === 0) return {}
  const { data } = await supabase.storage
    .from(bucket)
    .createSignedUrls(unique, 3600)
  return Object.fromEntries(
    (data ?? []).filter((d) => d.signedUrl).map((d) => [d.path, d.signedUrl]),
  )
}

/** Liste les fichiers d'un dossier Storage avec leur URL signée. */
export async function listFolder(supabase, bucket, folder) {
  const { data } = await supabase.storage.from(bucket).list(folder, {
    sortBy: { column: "created_at", order: "asc" },
  })
  const paths = (data ?? [])
    .filter((f) => f.id)
    .map((f) => `${folder}/${f.name}`)
  const urls = await signedUrls(supabase, bucket, paths)
  return paths.map((path) => ({ path, url: urls[path] }))
}
