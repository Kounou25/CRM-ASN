import "server-only"

import { z } from "zod"

import { streamText } from "@/lib/ai/gemini"
import { getCompanySettings } from "@/lib/data/settings"
import { createClient } from "@/lib/supabase/server"
import { fieldErrors } from "@/lib/validation/common"

const TONES = {
  formel: "formel et courtois",
  cordial: "cordial et chaleureux, tout en restant professionnel",
  ferme: "ferme et précis, sans être agressif",
}
const LENGTHS = {
  court: "court : un à deux paragraphes",
  moyen: "de longueur moyenne : trois à quatre paragraphes",
  long: "détaillé : quatre à six paragraphes",
}

const text = (max) => z.string().trim().max(max).optional().default("")

const draftSchema = z.object({
  instructions: z
    .string({ error: "Indiquez ce que le courrier doit dire." })
    .trim()
    .min(5, "Indiquez ce que le courrier doit dire.")
    .max(3000, "3000 caractères maximum."),
  tone: z.enum(Object.keys(TONES)).default("formel"),
  length: z.enum(Object.keys(LENGTHS)).default("moyen"),
  rewrite: z.boolean().default(false),
  client_id: z.string().trim().optional().default(""),
  recipient_name: text(200),
  recipient_contact: text(200),
  subject: text(300),
  place: text(100),
  letter_date: text(20),
  salutation: text(200),
  closing: text(1000),
  signatory_name: text(200),
  signatory_title: text(200),
  body: text(20000),
})

const SYSTEM = `Tu es l'assistant de rédaction d'une société de sécurité privée (gardiennage, surveillance de sites, agents de sécurité). Tu rédiges des courriers professionnels en français, clairs, polis et sans faute.

Règles :
- Écris uniquement le corps du courrier. N'écris ni l'en-tête, ni l'adresse, ni la date, ni la formule d'appel (« Madame, Monsieur, »), ni la formule de politesse finale, ni la signature : ces éléments sont ajoutés séparément.
- Sépare les paragraphes par une ligne vide. Pas de titres, pas de listes à puces sauf si les consignes le demandent.
- Tu peux mettre en gras un élément essentiel avec **texte**, avec parcimonie. N'utilise aucune autre syntaxe Markdown.
- N'invente aucun chiffre, montant, date, nom ou engagement qui ne figure pas dans les informations fournies. S'il manque une information indispensable, écris-la entre crochets, par exemple [date de début].
- Parle au nom de la société (« nous »).

Réponds exactement dans ce format :
OBJET: <objet du courrier, une ligne>
---
<corps du courrier>`

/**
 * Valide la demande et prépare la consigne envoyée à Gemini. Appelé par la
 * route /courriers/rediger (le rôle de l'utilisateur y est vérifié).
 */
export async function prepareDraft(input) {
  const parsed = draftSchema.safeParse(input)
  if (!parsed.success)
    return {
      ok: false,
      message: "Vérifiez les champs signalés.",
      errors: fieldErrors(parsed.error),
    }
  const data = parsed.data

  const [company, client] = await Promise.all([
    getCompanySettings().catch(() => null),
    clientContext(data.client_id),
  ])

  const prompt = [
    section("Société expéditrice", [
      line("Nom", company?.name),
      line("Ville", company?.city),
    ]),
    section("Destinataire", [
      line("Nom", data.recipient_name),
      line("À l'attention de", data.recipient_contact),
    ]),
    client,
    section("Courrier", [
      line("Objet souhaité", data.subject),
      line(
        "Lieu et date",
        [data.place, data.letter_date].filter(Boolean).join(", "),
      ),
      line("Formule d'appel déjà prévue", data.salutation),
      line("Formule de politesse déjà prévue", data.closing),
      line(
        "Signataire",
        [data.signatory_name, data.signatory_title].filter(Boolean).join(", "),
      ),
    ]),
    `Ton : ${TONES[data.tone]}.\nLongueur : ${LENGTHS[data.length]}.`,
    data.rewrite && data.body
      ? `Texte actuel à améliorer (garde les informations, améliore la rédaction en suivant les consignes) :\n"""\n${data.body}\n"""`
      : null,
    `Consignes de l'utilisateur :\n"""\n${data.instructions}\n"""`,
    data.subject
      ? "Garde l'objet souhaité tel quel sur la ligne OBJET, sauf s'il est vide."
      : "Propose un objet court et précis sur la ligne OBJET.",
  ]
    .filter(Boolean)
    .join("\n\n")

  return { ok: true, prompt, subject: data.subject }
}

/**
 * Rédaction en streaming : produit { type: "subject", value } (si l'objet du
 * formulaire est vide) puis des { type: "text", value } pour le corps.
 */
export async function* draftEvents({ prompt, subject, signal }) {
  const header = new DraftHeader()
  for await (const chunk of streamText({ system: SYSTEM, prompt, signal })) {
    for (const event of header.push(chunk)) {
      if (event.type === "subject" && subject) continue
      yield event
    }
  }
  yield* header.end()
}

/**
 * Sépare au fil de l'eau la ligne « OBJET: … » et le « --- » du corps.
 * Tolère une réponse qui commence directement par le corps.
 */
class DraftHeader {
  constructor() {
    this.buffer = ""
    this.state = "start" // start → separator → body
  }

  *push(chunk) {
    if (this.state === "body") {
      if (chunk) yield { type: "text", value: chunk }
      return
    }
    this.buffer += chunk.replace(/\r\n/g, "\n")
    if (this.state === "start") {
      const head = this.buffer.replace(/^\s*(```[a-z]*\n)?/i, "")
      const probe = head.replace(/^\*+/, "").toLowerCase()
      const mayBeSubject =
        probe.startsWith("objet") || "objet".startsWith(probe)
      if (!mayBeSubject) {
        this.state = "body"
        yield* this.flush(head.trimStart())
        return
      }
      const match = head.match(/^\**objet\**\s*:?\s*\**\s*(.*)\n/i)
      if (!match) return // ligne d'objet pas encore complète
      const subject = match[1].replace(/\*\*/g, "").trim().slice(0, 300)
      if (subject) yield { type: "subject", value: subject }
      this.buffer = head.slice(match[0].length)
      this.state = "separator"
    }
    // Saute les lignes vides et le « --- » qui suivent l'objet.
    const rest = this.buffer.replace(/^\s+/, "")
    if (!rest || (/^-+$/.test(rest) && rest.length < 3)) return
    if (/^-{3,}/.test(rest)) {
      if (!rest.includes("\n")) return
      this.state = "body"
      yield* this.flush(rest.replace(/^-{3,}[ \t]*\n\s*/, ""))
      return
    }
    this.state = "body"
    yield* this.flush(rest)
  }

  *flush(text) {
    this.buffer = ""
    if (text) yield { type: "text", value: text }
  }

  *end() {
    if (this.state === "body") return
    // Réponse très courte : on rend ce qui reste.
    const rest = this.buffer
      .replace(/^\s*(```[a-z]*\n)?/i, "")
      .replace(/^-{3,}\s*/, "")
      .trim()
    this.buffer = ""
    if (rest) yield { type: "text", value: rest }
  }
}

/** Informations du client existant et de ses sites, pour donner du contexte. */
async function clientContext(clientId) {
  if (!z.uuid().safeParse(clientId).success) return null
  const supabase = await createClient()
  const [{ data: client }, { data: sites }] = await Promise.all([
    supabase
      .from("clients")
      .select("name, client_type, contact_name, city, region, notes")
      .eq("id", clientId)
      .maybeSingle(),
    supabase
      .from("sites")
      .select("name, city, required_headcount, status")
      .eq("client_id", clientId)
      .order("name")
      .limit(20),
  ])
  if (!client) return null
  return section("Client existant", [
    line("Nom", client.name),
    line("Type", client.client_type),
    line("Contact", client.contact_name),
    line("Ville", [client.city, client.region].filter(Boolean).join(", ")),
    line("Notes internes", client.notes),
    sites?.length
      ? `Sites sécurisés pour ce client :\n${sites
          .map(
            (s) =>
              `  · ${s.name}${s.city ? ` (${s.city})` : ""}${
                s.required_headcount
                  ? `, ${s.required_headcount} agent(s) prévu(s)`
                  : ""
              }${s.status ? `, ${s.status}` : ""}`,
          )
          .join("\n")}`
      : null,
  ])
}

function line(label, value) {
  const clean = typeof value === "string" ? value.trim() : value
  return clean ? `${label} : ${clean}` : null
}

function section(title, lines) {
  const kept = lines.filter(Boolean)
  return kept.length ? `${title}\n${kept.join("\n")}` : null
}
