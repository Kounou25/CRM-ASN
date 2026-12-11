"use client"

import { useActionState, useState } from "react"
import { CircleAlert, Eye, EyeOff, LoaderCircle, LogIn } from "lucide-react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { fieldErrors, signInSchema } from "@/lib/validation/auth"
import { signIn } from "./actions"

export function LoginForm({ notice }) {
  const [state, formAction, isPending] = useActionState(signIn, {})
  const [clientErrors, setClientErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)

  const errors = { ...state.errors, ...clientErrors }
  const message = state.message ?? notice

  // Validation côté client avant l'envoi ; le serveur revalide avec le même schéma.
  function handleSubmit(event) {
    const data = new FormData(event.currentTarget)
    const parsed = signInSchema.safeParse({
      email: data.get("email"),
      password: data.get("password"),
    })
    if (!parsed.success) {
      event.preventDefault()
      setClientErrors(fieldErrors(parsed.error))
      return
    }
    setClientErrors({})
  }

  return (
    <form
      noValidate
      action={formAction}
      onSubmit={handleSubmit}
      className="grid gap-4"
    >
      {message && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}
      <div className="grid gap-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "email-error" : undefined}
        />
        {errors.email && (
          <p id="email-error" className="text-xs text-destructive-text">
            {errors.email}
          </p>
        )}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="password">Mot de passe</Label>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            className="pr-9"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : undefined}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="absolute top-1/2 right-0.5 -translate-y-1/2"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={
              showPassword
                ? "Masquer le mot de passe"
                : "Afficher le mot de passe"
            }
          >
            {showPassword ? <EyeOff /> : <Eye />}
          </Button>
        </div>
        {errors.password && (
          <p id="password-error" className="text-xs text-destructive-text">
            {errors.password}
          </p>
        )}
      </div>
      <Button type="submit" className="mt-1 w-full" disabled={isPending}>
        {isPending ? <LoaderCircle className="animate-spin" /> : <LogIn />}
        {isPending ? "Connexion..." : "Se connecter"}
      </Button>
    </form>
  )
}
