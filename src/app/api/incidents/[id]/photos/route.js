import * as incidents from "@/server/controllers/incidents-controller"
import { handle } from "@/server/http"

export const POST = handle(incidents.addPhotos)
export const DELETE = handle(incidents.deletePhoto)
