import { logout } from "@/server/controllers/auth-controller"
import { handle } from "@/server/http"

export const POST = handle(logout)
