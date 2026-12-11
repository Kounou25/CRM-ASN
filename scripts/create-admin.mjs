// Crée le premier administrateur (à lancer une seule fois).
// Usage : node --env-file=.env.local scripts/create-admin.mjs email@exemple.com "Nom complet" "MotDePasse"
// La clé secrète n'est lue que sur cette machine, jamais envoyée au navigateur.
import { createClient } from "@supabase/supabase-js"

const [email, fullName, password] = process.argv.slice(2)
const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const secretKey = process.env.SUPABASE_SECRET_KEY

if (!url || !secretKey) {
  console.error("NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SECRET_KEY doivent être définis dans .env.local.")
  process.exit(1)
}
if (!email || !fullName || !password || password.length < 8) {
  console.error('Usage : node --env-file=.env.local scripts/create-admin.mjs email "Nom complet" "mot de passe (8 caractères min.)"')
  process.exit(1)
}

const supabase = createClient(url, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const { data, error } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { full_name: fullName },
})
if (error) {
  console.error("Création du compte impossible :", error.message)
  process.exit(1)
}

const { error: profileError } = await supabase
  .from("profiles")
  .insert({ id: data.user.id, full_name: fullName, email, role: "admin" })

if (profileError) {
  await supabase.auth.admin.deleteUser(data.user.id)
  console.error("Création du profil impossible :", profileError.message)
  process.exit(1)
}

console.log(`Administrateur créé : ${email}`)
