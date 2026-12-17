import "server-only"

import { z } from "zod"

import { getIncident, listIncidents } from "@/lib/data/incidents"
import { PAGE_SIZE } from "@/lib/list"
import { incidentSchema, statusChangeSchema } from "@/lib/validation/incidents"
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
  INCIDENT_READERS,
  INCIDENT_WRITERS,
  changeStatus,
  insertIncident,
  photosFrom,
  removePhoto,
  updateIncidentRecord,
  uploadPhotos,
} from "@/server/services/incidents"

const LIST_PARAMS = [
  "q",
  "page",
  "sort",
  "dir",
  "status",
  "severity",
  "category",
  "site",
  "du",
  "au",
]
const incidentPatchSchema = incidentSchema.partial()

/** Identifiant de l'URL : un UUID, sinon 404 (évite une erreur SQL). */
async function incidentId(context) {
  const { id } = await context.params
  if (!z.uuid().safeParse(id).success)
    throw new ApiError(404, "Incident introuvable.")
  return id
}

/** Photos d'un corps multipart (champ « photos », plusieurs fichiers possibles). */
function photos(formData) {
  const { files, error } = photosFrom(formData)
  if (error) throw new ApiError(422, error, { photos: error })
  return files
}

function photoWarning(failed) {
  return failed ? `${failed} photo(s) n'ont pas pu être envoyées.` : undefined
}

/**
 * GET /api/incidents
 * Paramètres : q, page, sort (occurred_at|reference|severity|status), dir (asc|desc),
 * status (nouveau|en_cours|resolu|cloture|ouverts), severity, category, site (UUID),
 * du / au (AAAA-MM-JJ).
 */
export async function index(request) {
  const { supabase } = await authenticate(request, { roles: INCIDENT_READERS })
  const searchParams = request.nextUrl.searchParams
  const params = Object.fromEntries(
    LIST_PARAMS.filter((key) => searchParams.has(key)).map((key) => [
      key,
      searchParams.get(key),
    ]),
  )
  if (params.site && !z.uuid().safeParse(params.site).success)
    throw new ApiError(422, "Paramètre « site » invalide.")

  const { rows, total, page } = await listIncidents(params, supabase).catch(
    (error) => {
      throw dbError(error, "Les incidents n'ont pas pu être chargés.")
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

/** GET /api/incidents/:id — détail, historique des statuts et photos (URL signées 1 h). */
export async function show(request, context) {
  const { supabase } = await authenticate(request, { roles: INCIDENT_READERS })
  const id = await incidentId(context)
  const incident = await getIncident(id, supabase).catch((error) => {
    throw dbError(error, "L'incident n'a pas pu être chargé.")
  })
  if (!incident) throw new ApiError(404, "Incident introuvable.")
  return json({ data: incident })
}

/**
 * POST /api/incidents — JSON, ou multipart/form-data avec des fichiers « photos ».
 * Champs : title, description, category, severity, site_id,
 * occurred_at (AAAA-MM-JJTHH:MM, heure du Niger), reporter_employee_id,
 * reporter_name, notes.
 */
export async function create(request) {
  const { supabase } = await authenticate(request, { roles: INCIDENT_WRITERS })
  const { values, formData } = await readBody(request)
  const data = validate(incidentSchema, values)
  const files = photos(formData)

  const { incident, failed, error } = await insertIncident(
    supabase,
    data,
    files,
  )
  if (error) throw dbError(error, "L'incident n'a pas pu être enregistré.")
  return json(
    {
      data: incident,
      message: `Incident ${incident.reference} enregistré.`,
      warning: photoWarning(failed),
    },
    201,
  )
}

/**
 * PUT /api/incidents/:id   — remplace tous les champs (mêmes règles que la création).
 * PATCH /api/incidents/:id — ne modifie que les champs envoyés.
 * Le statut se change via POST /api/incidents/:id/status.
 */
async function save(request, context, schema) {
  const { supabase } = await authenticate(request, { roles: INCIDENT_WRITERS })
  const id = await incidentId(context)
  const { values, formData } = await readBody(request)
  const data = validate(schema, values)
  const files = photos(formData)
  if (Object.keys(data).length === 0 && files.length === 0)
    throw new ApiError(422, "Aucun champ à modifier.")

  const result =
    Object.keys(data).length > 0
      ? await updateIncidentRecord(supabase, id, data, files)
      : await addPhotosOnly(supabase, id, files)
  if (result.error)
    throw dbError(result.error, "L'incident n'a pas pu être modifié.")
  if (!result.found) throw new ApiError(404, "Incident introuvable.")

  const incident = await getIncident(id, supabase)
  return json({
    data: incident,
    message: "Incident enregistré.",
    warning: photoWarning(result.failed),
  })
}

async function addPhotosOnly(supabase, id, files) {
  const { data, error } = await supabase
    .from("incidents")
    .select("id")
    .eq("id", id)
    .maybeSingle()
  if (error) return { error }
  if (!data) return { found: false }
  return { found: true, failed: await uploadPhotos(supabase, id, files) }
}

export function replace(request, context) {
  return save(request, context, incidentSchema)
}

export function patch(request, context) {
  return save(request, context, incidentPatchSchema)
}

/**
 * POST /api/incidents/:id/status — { status, comment? }
 * Transitions autorisées : voir INCIDENT_TRANSITIONS (contrôlées par la base).
 * Un incident ne se supprime pas : on le clôture (status = « cloture »).
 */
export async function updateStatus(request, context) {
  const { supabase } = await authenticate(request, { roles: INCIDENT_WRITERS })
  const id = await incidentId(context)
  const { values } = await readBody(request)
  const data = validate(statusChangeSchema, values)

  const { incident, error } = await changeStatus(supabase, id, data)
  if (error) throw dbError(error, "Le statut n'a pas pu être modifié.")
  return json({ data: incident, message: "Statut mis à jour." })
}

/** POST /api/incidents/:id/photos — multipart/form-data, fichiers « photos ». */
export async function addPhotos(request, context) {
  const { supabase } = await authenticate(request, { roles: INCIDENT_WRITERS })
  const id = await incidentId(context)
  const { formData } = await readBody(request)
  if (!formData)
    throw new ApiError(415, "Envoyez les photos en multipart/form-data.")
  const files = photos(formData)
  if (files.length === 0)
    throw new ApiError(422, "Aucune photo reçue.", {
      photos: "Aucune photo reçue.",
    })

  const result = await addPhotosOnly(supabase, id, files)
  if (result.error)
    throw dbError(result.error, "Les photos n'ont pas pu être envoyées.")
  if (!result.found) throw new ApiError(404, "Incident introuvable.")
  if (result.failed === files.length)
    throw new ApiError(502, "Les photos n'ont pas pu être envoyées.")

  const { photos: list } = await getIncident(id, supabase)
  return json(
    {
      data: list,
      message: "Photos ajoutées.",
      warning: photoWarning(result.failed),
    },
    201,
  )
}

/** DELETE /api/incidents/:id/photos — { path } (chemin renvoyé dans « photos »). */
export async function deletePhoto(request, context) {
  const { supabase } = await authenticate(request, { roles: INCIDENT_WRITERS })
  const id = await incidentId(context)
  const { values } = await readBody(request)
  const path = values.path ?? request.nextUrl.searchParams.get("path")

  const { invalid, error } = await removePhoto(supabase, id, path)
  if (invalid)
    throw new ApiError(422, "Photo invalide.", { path: "Photo invalide." })
  if (error) throw dbError(error, "La photo n'a pas pu être supprimée.")
  return noContent()
}
