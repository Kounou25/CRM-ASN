import * as reports from "@/server/controllers/reports-controller"
import { handle } from "@/server/http"

export const POST = handle(reports.addPhotos)
export const DELETE = handle(reports.deletePhoto)
