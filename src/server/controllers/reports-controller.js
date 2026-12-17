import "server-only"

import { z } from "zod"

import { getReport, listReports } from "@/lib/data/reports"
import { PAGE_SIZE } from "@/lib/list"
import { reportSchema } from "@/lib/validation/reports"
import { authenticate } from "@/server/auth"
import {
  ApiError,
  dbError,
  json,
  noContent,
  readBody,
  validate,
} from "@/server/http"
import {
  REPORT_DELETERS,
  REPORT_READERS,
  REPORT_WRITERS,
  deleteReportRecord,
  expectedAgents as loadExpectedAgents,
  insertReport,
  photosFrom,
  removeReportPhoto,
  updateReportRecord,
} from "@/server/services/reports"

const LIST_PARAMS = ["page", "dir", "site", "controleur", "du", "au"]
const reportPatchSchema = reportSchema.partial()
const isUuid = (value) => z.uuid().safeParse(value).success

async function reportId(context) {
  const { id } = await context.params
  if (!isUuid(id)) throw new ApiError(404, "Rapport introuvable.")
  return id
}

function photos(formData) {
  const { files, error } = photosFrom(formData)
  if (error) throw new ApiError(422, error, { photos: error })
  return files
}

function photoWarning(failed) {
  return failed ? `${failed} photo(s) n'ont pas pu être envoyées.` : undefined
}

/** Traduit le résultat d'une écriture du service en erreur HTTP. */
function assertWritten(result, fallback) {
  if (result.error)
    throw dbError(
      result.error,
      result.agentsFailed
        ? "Les agents du rapport n'ont pas pu être enregistrés."
        : fallback,
    )
  if (result.notFound) throw new ApiError(404, "Rapport introuvable.")
  if (result.forbidden)
    throw new ApiError(403, "Vous ne pouvez modifier que vos propres rapports.")
}

/**
 * GET /api/rapports-controle
 * Paramètres : page, dir (asc|desc, par date de contrôle), site (UUID),
 * controleur (UUID d'employé), du / au (AAAA-MM-JJ).
 * Chaque ligne contient les compteurs expected / present / absent / en_retard.
 */
export async function index(request) {
  const { supabase } = await authenticate(request, { roles: REPORT_READERS })
  const searchParams = request.nextUrl.searchParams
  const params = Object.fromEntries(
    LIST_PARAMS.filter((key) => searchParams.has(key)).map((key) => [
      key,
      searchParams.get(key),
    ]),
  )
  for (const key of ["site", "controleur"]) {
    if (params[key] && !isUuid(params[key]))
      throw new ApiError(422, `Paramètre « ${key} » invalide.`)
  }

  const { rows, total, page } = await listReports(params, supabase).catch(
    (error) => {
      throw dbError(error, "Les rapports n'ont pas pu être chargés.")
    },
  )
  return json({
    data: rows,
    pagination: {
      page,
      page_size: PAGE_SIZE,
      total,
      total_pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    },
  })
}

/**
 * GET /api/rapports-controle/agents-attendus?site=<uuid>&at=AAAA-MM-JJTHH:MM
 * Agents affectés au site à cet instant : sert à préremplir la liste « agents ».
 */
export async function expectedAgents(request) {
  const { supabase } = await authenticate(request, { roles: REPORT_WRITERS })
  const searchParams = request.nextUrl.searchParams
  const site = searchParams.get("site")
  const at = searchParams.get("at")
  const errors = {}
  if (!isUuid(site)) errors.site = "Sélectionnez le site contrôlé."
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(at ?? ""))
    errors.at = "Date et heure invalides (AAAA-MM-JJTHH:MM)."
  if (Object.keys(errors).length)
    throw new ApiError(422, "Vérifiez les paramètres signalés.", errors)

  const { agents, error } = await loadExpectedAgents(supabase, site, at)
  if (error)
    throw dbError(error, "Les agents attendus n'ont pas pu être chargés.")
  return json({ data: agents })
}

/** GET /api/rapports-controle/:id — détail, agents contrôlés et photos (URL signées 1 h). */
export async function show(request, context) {
  const { supabase } = await authenticate(request, { roles: REPORT_READERS })
  const id = await reportId(context)
  const report = await getReport(id, supabase).catch((error) => {
    throw dbError(error, "Le rapport n'a pas pu être chargé.")
  })
  if (!report) throw new ApiError(404, "Rapport introuvable.")
  return json({ data: report })
}

/**
 * POST /api/rapports-controle — JSON, ou multipart/form-data avec des fichiers
 * « photos » (le champ « agents » est alors une chaîne JSON).
 * Champs : site_id, controller_id, controlled_at (AAAA-MM-JJTHH:MM, heure du Niger),
 * notes, agents: [{ employee_id, assignment_id?, presence, remark? }].
 */
export async function create(request) {
  const { supabase, user } = await authenticate(request, {
    roles: REPORT_WRITERS,
  })
  const { values, formData } = await readBody(request)
  const data = validate(reportSchema, values)
  const files = photos(formData)

  const result = await insertReport(supabase, user.id, data, files)
  assertWritten(result, "Le rapport n'a pas pu être enregistré.")
  const report = await getReport(result.report.id, supabase)
  return json(
    {
      data: report,
      message: "Rapport enregistré.",
      warning: photoWarning(result.failed),
    },
    201,
  )
}

/**
 * PUT /api/rapports-controle/:id   — remplace tous les champs et les agents.
 * PATCH /api/rapports-controle/:id — ne modifie que les champs envoyés ;
 * « agents », s'il est envoyé, remplace toute la liste.
 * Un responsable opérationnel ne modifie que ses propres rapports (403 sinon).
 */
async function save(request, context, schema) {
  const { supabase } = await authenticate(request, { roles: REPORT_WRITERS })
  const id = await reportId(context)
  const { values, formData } = await readBody(request)
  const data = validate(schema, values)
  const files = photos(formData)
  if (Object.keys(data).length === 0 && files.length === 0)
    throw new ApiError(422, "Aucun champ à modifier.")

  const result = await updateReportRecord(supabase, id, data, files)
  assertWritten(result, "Le rapport n'a pas pu être modifié.")
  const report = await getReport(id, supabase)
  return json({
    data: report,
    message: "Rapport enregistré.",
    warning: photoWarning(result.failed),
  })
}

export function replace(request, context) {
  return save(request, context, reportSchema)
}

export function patch(request, context) {
  return save(request, context, reportPatchSchema)
}

/** DELETE /api/rapports-controle/:id — administrateur uniquement. */
export async function destroy(request, context) {
  const { supabase } = await authenticate(request, { roles: REPORT_DELETERS })
  const id = await reportId(context)
  const result = await deleteReportRecord(supabase, id)
  if (result.error)
    throw dbError(result.error, "Le rapport n'a pas pu être supprimé.")
  if (result.notFound) throw new ApiError(404, "Rapport introuvable.")
  return noContent()
}

/** POST /api/rapports-controle/:id/photos — multipart/form-data, fichiers « photos ». */
export async function addPhotos(request, context) {
  const { supabase } = await authenticate(request, { roles: REPORT_WRITERS })
  const id = await reportId(context)
  const { formData } = await readBody(request)
  if (!formData)
    throw new ApiError(415, "Envoyez les photos en multipart/form-data.")
  const files = photos(formData)
  if (files.length === 0)
    throw new ApiError(422, "Aucune photo reçue.", {
      photos: "Aucune photo reçue.",
    })

  const result = await updateReportRecord(supabase, id, {}, files)
  assertWritten(result, "Les photos n'ont pas pu être envoyées.")
  if (result.failed === files.length)
    throw new ApiError(502, "Les photos n'ont pas pu être envoyées.")

  const { photos: list } = await getReport(id, supabase)
  return json(
    {
      data: list,
      message: "Photos ajoutées.",
      warning: photoWarning(result.failed),
    },
    201,
  )
}

/** DELETE /api/rapports-controle/:id/photos — { path } (chemin renvoyé dans « photos »). */
export async function deletePhoto(request, context) {
  const { supabase } = await authenticate(request, { roles: REPORT_WRITERS })
  const id = await reportId(context)
  const { values } = await readBody(request)
  const path = values.path ?? request.nextUrl.searchParams.get("path")

  const { invalid, error } = await removeReportPhoto(supabase, id, path)
  if (invalid)
    throw new ApiError(422, "Photo invalide.", { path: "Photo invalide." })
  if (error) throw dbError(error, "La photo n'a pas pu être supprimée.")
  return noContent()
}
