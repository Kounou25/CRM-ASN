import "server-only"

import { NextResponse, connection } from "next/server"

import { actionError } from "@/lib/actions"
import { fieldErrors, formValues } from "@/lib/validation/common"

/** Erreur métier traduite en réponse HTTP JSON par `handle()`. */
export class ApiError extends Error {
  constructor(status, message, errors) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

export function json(data, status = 200) {
  return NextResponse.json(data, { status })
}

export function noContent() {
  return new Response(null, { status: 204 })
}

/**
 * Enveloppe un handler de contrôleur : toute ApiError devient une réponse
 * { error: { message, errors? } } ; le reste devient une 500 journalisée.
 */
export function handle(handler) {
  return async (request, context) => {
    // Réponses toujours calculées à la requête (jamais prérendues au build).
    await connection()
    try {
      return await handler(request, context)
    } catch (error) {
      if (error instanceof ApiError) {
        return json(
          {
            error: {
              message: error.message,
              ...(error.errors ? { errors: error.errors } : {}),
            },
          },
          error.status,
        )
      }
      // Signaux internes de Next.js (redirect, notFound, rendu dynamique…).
      if (typeof error?.digest === "string") throw error
      console.error(error)
      return json({ error: { message: "Erreur interne du serveur." } }, 500)
    }
  }
}

/**
 * Lit le corps de la requête : JSON ou formulaire (multipart / urlencoded).
 * Renvoie { values, formData } ; formData n'existe que pour un formulaire
 * (utile pour les fichiers).
 */
export async function readBody(request) {
  const type = request.headers.get("content-type") ?? ""
  if (type.includes("multipart/form-data") || type.includes("urlencoded")) {
    const formData = await request.formData().catch(() => {
      throw new ApiError(400, "Formulaire illisible.")
    })
    return { values: formValues(formData), formData }
  }
  const text = await request.text()
  if (!text) return { values: {} }
  try {
    const values = JSON.parse(text)
    if (!values || typeof values !== "object" || Array.isArray(values))
      throw new Error()
    return { values }
  } catch {
    throw new ApiError(400, "Corps JSON invalide.")
  }
}

/** Valide avec un schéma Zod ; 422 avec le détail par champ sinon. */
export function validate(schema, values) {
  const parsed = schema.safeParse(values)
  if (!parsed.success) {
    throw new ApiError(
      422,
      "Vérifiez les champs signalés.",
      fieldErrors(parsed.error),
    )
  }
  return parsed.data
}

/** Statut HTTP correspondant à une erreur Supabase / PostgreSQL. */
function statusOf(error) {
  switch (error?.code) {
    case "42501":
    case "PGRST301":
      return 403
    case "P0002":
    case "PGRST116":
      return 404
    case "P0001":
    case "23505":
    case "23503":
      return 409
    case "22P02":
    case "23514":
      return 422
    default:
      return 500
  }
}

/** Erreur base de données → ApiError, avec le même message que l'interface. */
export function dbError(error, fallback) {
  const { message } = actionError(error, fallback)
  return new ApiError(statusOf(error), message)
}
