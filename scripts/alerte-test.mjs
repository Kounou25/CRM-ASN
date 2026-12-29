// Crée une alerte de test, pour vérifier la page Alertes sans l'application mobile.
// Usage : node --env-file=.env.local scripts/alerte-test.mjs ["Nom du client"]
// Sans nom, le premier client actif est utilisé. Position : au hasard dans Niamey.
import { createClient } from "@supabase/supabase-js"

const name = process.argv[2]
const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const secretKey = process.env.SUPABASE_SECRET_KEY
if (!url || !secretKey) {
  console.error("NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SECRET_KEY doivent être définis dans .env.local.")
  process.exit(1)
}

const supabase = createClient(url, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

let query = supabase.from("clients").select("id, name").eq("status", "actif")
if (name) query = query.eq("name", name)
const { data: clients, error } = await query.order("name").limit(1)
if (error || !clients.length) {
  console.error(error?.message ?? "Aucun client actif trouvé. Créez-en un, ou vérifiez le nom.")
  process.exit(1)
}

const around = (center) => center + (Math.random() - 0.5) * 0.06
const { data: alert, error: alertError } = await supabase
  .from("alerts")
  .insert({
    reference: "",
    client_id: clients[0].id,
    latitude: around(13.5127),
    longitude: around(2.1128),
    accuracy: 15,
    message: "Alerte de test",
  })
  .select("reference")
  .single()
if (alertError) {
  console.error("Alerte non créée :", alertError.message)
  process.exit(1)
}
console.log(`${alert.reference} créée pour ${clients[0].name}. Clôturez-la en « Fausse alerte » après le test.`)
