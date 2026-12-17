import * as references from "@/server/controllers/references-controller"
import { handle } from "@/server/http"

export const GET = handle(references.employees)
