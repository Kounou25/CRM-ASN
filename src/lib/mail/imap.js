import "server-only"

import { ImapFlow } from "imapflow"

import { getMailConfig } from "./config"

export const MAIL_PAGE_SIZE = 25

/** Erreur lisible à afficher dans l'interface. */
export class MailError extends Error {}

/** Ouvre une connexion IMAP, exécute `fn`, puis ferme la connexion. */
export async function withImap(fn, override) {
  const config = override ?? (await getMailConfig())
  if (!config.configured) throw new MailError("Messagerie non configurée.")
  const client = new ImapFlow({
    ...config.imap,
    logger: false,
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 60_000,
  })
  // Une coupure réseau ne doit pas faire tomber le serveur Next.
  client.on("error", (error) => console.error("IMAP :", error.message))
  try {
    await client.connect()
  } catch (error) {
    console.error(error)
    throw new MailError(
      error.authenticationFailed
        ? "Identifiants refusés par le serveur de réception (IMAP). Vérifiez l'adresse et le mot de passe."
        : "Connexion au serveur de réception (IMAP) impossible. Vérifiez le serveur et le port.",
    )
  }
  try {
    return await fn(client)
  } finally {
    await client.logout().catch(() => client.close())
  }
}

const SPECIAL = {
  "\\Inbox": { label: "Boîte de réception", order: 0 },
  "\\Sent": { label: "Envoyés", order: 1 },
  "\\Drafts": { label: "Brouillons", order: 2 },
  "\\Junk": { label: "Indésirables", order: 3 },
  "\\Trash": { label: "Corbeille", order: 4 },
  "\\Archive": { label: "Archives", order: 5 },
}

function folderInfo(box) {
  const special =
    box.path.toUpperCase() === "INBOX"
      ? SPECIAL["\\Inbox"]
      : SPECIAL[box.specialUse]
  return {
    path: box.path,
    label: special?.label ?? box.name,
    specialUse:
      box.path.toUpperCase() === "INBOX" ? "\\Inbox" : (box.specialUse ?? null),
    order: special?.order ?? 10,
  }
}

async function folders(client) {
  const boxes = await client.list()
  return boxes
    .filter((box) => !box.flags?.has("\\Noselect"))
    .map(folderInfo)
    .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label, "fr"))
}

async function findSpecial(client, specialUse) {
  return (await folders(client)).find((f) => f.specialUse === specialUse)?.path
}

function address(list) {
  return (list ?? []).map((a) => ({
    name: a.name || "",
    address: a.address || "",
  }))
}

function hasAttachment(structure) {
  if (!structure) return false
  if (structure.disposition === "attachment") return true
  return (structure.childNodes ?? []).some(hasAttachment)
}

function summary(msg) {
  return {
    uid: msg.uid,
    subject: msg.envelope?.subject || "(sans objet)",
    from: address(msg.envelope?.from),
    to: address(msg.envelope?.to),
    date: (msg.envelope?.date ?? msg.internalDate)?.toISOString() ?? null,
    seen: msg.flags?.has("\\Seen") ?? false,
    flagged: msg.flags?.has("\\Flagged") ?? false,
    attachment: hasAttachment(msg.bodyStructure),
  }
}

// En-têtes seulement : ni le contenu des messages, ni les pièces jointes.
const SUMMARY_FIELDS = {
  uid: true,
  envelope: true,
  flags: true,
  internalDate: true,
  bodyStructure: true,
}

/**
 * Une page de messages (les plus récents d'abord) d'un dossier déjà ouvert.
 * Sans recherche, la page est lue par numéros de séquence : le serveur ne
 * renvoie que les 25 messages demandés, sans parcourir toute la boîte.
 */
async function messagePage(client, page, q) {
  let range
  let options = {}
  let total
  if (q) {
    const found = await client.search(
      { or: [{ subject: q }, { from: q }, { to: q }] },
      { uid: true },
    )
    const uids = (found || []).sort((a, b) => b - a)
    total = uids.length
    const pageUids = uids.slice(
      (page - 1) * MAIL_PAGE_SIZE,
      page * MAIL_PAGE_SIZE,
    )
    if (pageUids.length) range = pageUids.join(",")
    options = { uid: true }
  } else {
    total = client.mailbox?.exists ?? 0
    const last = total - (page - 1) * MAIL_PAGE_SIZE
    if (last >= 1) range = `${Math.max(1, last - MAIL_PAGE_SIZE + 1)}:${last}`
  }
  const messages = []
  if (range) {
    for await (const msg of client.fetch(range, SUMMARY_FIELDS, options))
      messages.push(summary(msg))
    messages.sort((a, b) => b.uid - a.uid)
  }
  return {
    messages,
    total,
    hasMore: page * MAIL_PAGE_SIZE < total,
  }
}

/** Dossiers de la boîte, puis la première page du dossier demandé. */
export async function listMailbox({ folder = "INBOX", q = "" }) {
  return withImap(async (client) => {
    const allFolders = await folders(client)
    const current =
      allFolders.find((f) => f.path === folder) ??
      allFolders.find((f) => f.specialUse === "\\Inbox") ??
      allFolders[0]
    if (!current)
      return {
        folders: allFolders,
        folder: null,
        messages: [],
        total: 0,
        hasMore: false,
      }

    const lock = await client.getMailboxLock(current.path, { readOnly: true })
    try {
      const result = await messagePage(client, 1, q)
      const unread =
        current.specialUse === "\\Inbox"
          ? ((await client.status(current.path, { unseen: true }))?.unseen ?? 0)
          : null
      return { folders: allFolders, folder: current, ...result, unread }
    } finally {
      lock.release()
    }
  })
}

/** Page suivante d'un dossier (« Charger plus »). */
export async function listMessages({ folder, page, q = "" }) {
  return withImap(async (client) => {
    const lock = await client.getMailboxLock(folder, { readOnly: true })
    try {
      return await messagePage(client, page, q)
    } finally {
      lock.release()
    }
  })
}

/**
 * Parties utiles d'un message d'après sa structure (BODYSTRUCTURE) :
 * textes à afficher, images intégrées (cid:) et pièces jointes.
 */
export function messageParts(structure) {
  const parts = { text: [], html: [], inline: [], attachments: [] }
  const walk = (node) => {
    if (!node) return
    if (node.childNodes?.length && node.type !== "message/rfc822") {
      for (const child of node.childNodes) walk(child)
      return
    }
    const part = node.part ?? "1"
    const filename =
      node.dispositionParameters?.filename || node.parameters?.name || ""
    const attached = node.disposition === "attachment"
    if (!attached && !filename && node.type === "text/plain")
      parts.text.push(part)
    else if (!attached && !filename && node.type === "text/html")
      parts.html.push(part)
    else if (!attached && node.id && node.type.startsWith("image/"))
      parts.inline.push({
        part,
        cid: node.id.replace(/^<|>$/g, ""),
        type: node.type,
        size: node.size ?? 0,
      })
    else
      parts.attachments.push({
        part,
        filename:
          filename ||
          (node.type === "message/rfc822"
            ? "message.eml"
            : `piece-jointe-${parts.attachments.length + 1}`),
        contentType: node.type,
        // Taille encodée (base64) ramenée à la taille réelle du fichier.
        size: Math.round(
          (node.size ?? 0) * (node.encoding === "base64" ? 0.75 : 1),
        ),
      })
  }
  walk(structure)
  return parts
}

async function downloadPart(client, uid, part) {
  const { content } = await client.download(String(uid), part, { uid: true })
  if (!content) return null
  const chunks = []
  for await (const chunk of content) chunks.push(chunk)
  return Buffer.concat(chunks)
}

const INLINE_LIMIT = 2 * 1024 * 1024
const TEXT_LIMIT = 5 * 1024 * 1024

/** Version texte d'un message HTML (citation dans une réponse). */
function htmlToText(html) {
  return html
    .replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

function messageIds(header) {
  return header?.match(/<[^<>\s]+>/g) ?? []
}

/**
 * Message à afficher (et marqué comme lu), ou null. Seuls les textes et les
 * images intégrées sont téléchargés : les pièces jointes restent sur le
 * serveur jusqu'à ce qu'on clique dessus.
 */
export async function getMessage(
  folder,
  uid,
  { markSeen = true, inlineImages = true } = {},
) {
  return withImap(async (client) => {
    const lock = await client.getMailboxLock(folder)
    try {
      const msg = await client.fetchOne(
        String(uid),
        {
          uid: true,
          envelope: true,
          flags: true,
          internalDate: true,
          bodyStructure: true,
          headers: ["references"],
        },
        { uid: true },
      )
      if (!msg?.envelope) return null
      const parts = messageParts(msg.bodyStructure)

      const read = async (list) => {
        const texts = []
        for (const part of list) {
          const buffer = await downloadPart(client, uid, part)
          if (buffer && buffer.length <= TEXT_LIMIT)
            texts.push(buffer.toString("utf8"))
        }
        return texts.join("\n")
      }
      let html = (await read(parts.html)) || null
      const text = (await read(parts.text)) || (html ? htmlToText(html) : "")

      // Images intégrées (cid:) remplacées par leur contenu.
      if (html && inlineImages) {
        for (const img of parts.inline) {
          if (img.size > INLINE_LIMIT || !html.includes(`cid:${img.cid}`))
            continue
          const buffer = await downloadPart(client, uid, img.part)
          if (buffer)
            html = html.replaceAll(
              `cid:${img.cid}`,
              `data:${img.type};base64,${buffer.toString("base64")}`,
            )
        }
      }

      if (markSeen && !msg.flags?.has("\\Seen"))
        await client.messageFlagsAdd(String(uid), ["\\Seen"], { uid: true })

      const envelope = msg.envelope
      return {
        uid: msg.uid,
        folder,
        subject: envelope.subject || "(sans objet)",
        from: address(envelope.from),
        to: address(envelope.to),
        cc: address(envelope.cc),
        replyTo: address(envelope.replyTo),
        date: (envelope.date ?? msg.internalDate)?.toISOString() ?? null,
        messageId: envelope.messageId ?? null,
        references: messageIds(
          msg.headers?.toString("utf8").replace(/\r?\n[ \t]+/g, " "),
        ),
        html,
        text,
        attachments: parts.attachments,
      }
    } finally {
      lock.release()
    }
  })
}

/** Contenu d'une pièce jointe, téléchargée seule, ou null. */
export async function getAttachment(folder, uid, part) {
  return withImap(async (client) => {
    const lock = await client.getMailboxLock(folder, { readOnly: true })
    try {
      const msg = await client.fetchOne(
        String(uid),
        { uid: true, bodyStructure: true },
        { uid: true },
      )
      const att = messageParts(msg?.bodyStructure).attachments.find(
        (a) => a.part === part,
      )
      if (!att) return null
      const content = await downloadPart(client, uid, part)
      if (!content) return null
      return {
        filename: att.filename,
        contentType: att.contentType || "application/octet-stream",
        content,
      }
    } finally {
      lock.release()
    }
  })
}

export async function setSeen(folder, uid, seen) {
  return withImap(async (client) => {
    const lock = await client.getMailboxLock(folder)
    try {
      if (seen)
        await client.messageFlagsAdd(String(uid), ["\\Seen"], { uid: true })
      else
        await client.messageFlagsRemove(String(uid), ["\\Seen"], { uid: true })
    } finally {
      lock.release()
    }
  })
}

/** Met le message à la corbeille ; depuis la corbeille, le supprime définitivement. */
export async function trashMessage(folder, uid) {
  return withImap(async (client) => {
    const trash = await findSpecial(client, "\\Trash")
    const lock = await client.getMailboxLock(folder)
    try {
      if (trash && trash !== folder)
        await client.messageMove(String(uid), trash, { uid: true })
      else await client.messageDelete(String(uid), { uid: true })
    } finally {
      lock.release()
    }
  })
}

/** Copie d'un message envoyé dans le dossier « Envoyés », s'il existe. */
export async function saveToSent(raw) {
  return withImap(async (client) => {
    const sent = await findSpecial(client, "\\Sent")
    if (sent) await client.append(sent, raw, ["\\Seen"])
    return Boolean(sent)
  })
}

/** Test de connexion IMAP avec des paramètres donnés (page Configuration). */
export async function testImap(config) {
  return withImap(async (client) => {
    const boxes = await client.list()
    return { folders: boxes.length }
  }, config)
}
