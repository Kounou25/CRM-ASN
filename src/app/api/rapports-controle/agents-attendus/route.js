import * as reports from "@/server/controllers/reports-controller"
import { handle } from "@/server/http"

export const GET = handle(reports.expectedAgents)
