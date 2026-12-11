import "server-only"

import {
  createCipheriv,
  createDecipheriv,
  hkdfSync,
  randomBytes,
} from "node:crypto"

/**
 * Chiffrement du mot de passe de la messagerie (AES-256-GCM).
 * Clé dérivée de MAIL_ENCRYPTION_KEY si elle existe, sinon de la clé secrète
 * Supabase : deux secrets qui ne quittent jamais le serveur. Si la clé change,
 * il suffit de ressaisir le mot de passe dans Messagerie > Configuration.
 */
function key() {
  const material =
    process.env.MAIL_ENCRYPTION_KEY || process.env.SUPABASE_SECRET_KEY
  if (!material) return null
  return Buffer.from(
    hkdfSync("sha256", material, "africa-security", "mail-password", 32),
  )
}

export function canEncrypt() {
  return key() !== null
}

export function encryptSecret(plain) {
  const k = key()
  if (!k) throw new Error("Clé de chiffrement absente.")
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", k, iv)
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()])
  return [
    "v1",
    iv.toString("base64"),
    cipher.getAuthTag().toString("base64"),
    data.toString("base64"),
  ].join(":")
}

/** Mot de passe en clair, ou null s'il ne peut pas être déchiffré. */
export function decryptSecret(stored) {
  const k = key()
  if (!k || !stored) return null
  try {
    const [version, iv, tag, data] = stored.split(":")
    if (version !== "v1") return null
    const decipher = createDecipheriv(
      "aes-256-gcm",
      k,
      Buffer.from(iv, "base64"),
    )
    decipher.setAuthTag(Buffer.from(tag, "base64"))
    return Buffer.concat([
      decipher.update(Buffer.from(data, "base64")),
      decipher.final(),
    ]).toString("utf8")
  } catch {
    return null
  }
}
