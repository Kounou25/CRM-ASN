import * as reports from "@/server/controllers/reports-controller"
import { handle } from "@/server/http"

export const GET = handle(reports.show)
export const PUT = handle(reports.replace)
export const PATCH = handle(reports.patch)
export const DELETE = handle(reports.destroy)
