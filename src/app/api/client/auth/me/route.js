import * as client from "@/server/controllers/client-controller"
import { handle } from "@/server/http"

export const GET = handle(client.me)
