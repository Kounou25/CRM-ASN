import * as client from "@/server/controllers/client-controller"
import { handle } from "@/server/http"

export const POST = handle(client.triggerAlert)
