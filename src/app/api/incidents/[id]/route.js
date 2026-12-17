import * as incidents from "@/server/controllers/incidents-controller"
import { handle } from "@/server/http"

export const GET = handle(incidents.show)
export const PUT = handle(incidents.replace)
export const PATCH = handle(incidents.patch)
