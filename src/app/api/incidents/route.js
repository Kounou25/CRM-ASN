import * as incidents from "@/server/controllers/incidents-controller"
import { handle } from "@/server/http"

export const GET = handle(incidents.index)
export const POST = handle(incidents.create)
