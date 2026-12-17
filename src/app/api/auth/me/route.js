import { me } from "@/server/controllers/auth-controller"
import { handle } from "@/server/http"

export const GET = handle(me)
