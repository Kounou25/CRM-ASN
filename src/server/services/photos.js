import "server-only"

import { randomUUID } from "node:crypto"

import { fileExtension, isFile, uploadFile } from "@/lib/actions"

const MAX_PHOTO = 5 * 1024 * 1024
const MAX_PHOTOS = 10

/** Photos jointes à un formulaire (champ « photos »), vérifiées. */
export function photosFrom(formData) {
  const files = formData ? formData.getAll("photos").filter(isFile) : []
  for (const file of files) {
    if (!file.type.startsWith("image/"))
      return { error: "Les photos doivent être des images." }
    if (file.size > MAX_PHOTO)
      return { error: "Chaque photo doit faire 5 Mo maximum." }
  }
  if (files.length > MAX_PHOTOS)
    return { error: `${MAX_PHOTOS} photos maximum par envoi.` }
  return { files }
}

/** Envoie les photos dans `bucket/folder/` ; renvoie le nombre d'échecs. */
export async function uploadPhotos(supabase, bucket, folder, files) {
  let failed = 0
  for (const file of files) {
    try {
      await uploadFile(
        supabase,
        bucket,
        `${folder}/${randomUUID()}.${fileExtension(file)}`,
        file,
      )
    } catch {
      failed += 1
    }
  }
  return failed
}

/** Supprime une photo du dossier `folder` ; `invalid` si le chemin n'y est pas. */
export async function removePhotoFrom(supabase, bucket, folder, path) {
  if (
    typeof path !== "string" ||
    !path.startsWith(`${folder}/`) ||
    path.includes("..")
  )
    return { invalid: true }
  const { error } = await supabase.storage.from(bucket).remove([path])
  return error ? { error } : {}
}
