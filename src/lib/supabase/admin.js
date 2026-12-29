import "server-only"

import { createClient } from "@supabase/supabase-js"

/**
 * Client Supabase avec la clé secrète : contourne le RLS.
 * Réservé à la gestion des comptes (module Utilisateurs, compte mobile des clients), toujours après
 * un contrôle requireRole("admin"). Ne jamais l'importer côté client.
 */
export function createAdminClient() {
  const secretKey = process.env.SUPABASE_SECRET_KEY
  if (!secretKey) {
    throw new Error("SUPABASE_SECRET_KEY manquante dans .env.local.")
  }
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}
