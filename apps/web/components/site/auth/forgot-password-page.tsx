"use client"

import { useState } from "react"
import Link from "next/link"
import { MailIcon } from "lucide-react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { TurnstileWidget } from "@/components/auth/turnstile-widget"
import { AuthStatusPage, AUTH_STATUS_FOCUS } from "./auth-status-page"
import { authClient } from "@/lib/auth/auth-client"
import { forgotPasswordSchema } from "@/lib/validations/auth"

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()
const REQUEST_ERROR = "Couldn't send that. Try again in a minute."

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [captchaReset, setCaptchaReset] = useState(0)
  const form = useForm<{ email: string }>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  })
  async function submit({ email }: { email: string }) {
    setError(null)
    try {
      if (SITE_KEY && !captchaToken) throw new Error("Security check required")
      const result = await authClient.requestPasswordReset({
        email,
        redirectTo: "/reset-password",
        fetchOptions: captchaToken
          ? { headers: { "x-captcha-response": captchaToken } }
          : undefined,
      })
      if (result.error) throw new Error("Request failed")
      setSent(true)
    } catch {
      setError(REQUEST_ERROR)
      setCaptchaToken(null)
      setCaptchaReset((value) => value + 1)
    }
  }
  return (
    <AuthStatusPage
      title={sent ? "Check your email" : "Forgot your password?"}
      description={
        sent
          ? "If an account exists, we sent a link."
          : "Enter your email and we'll send you a link to choose a new password."
      }
      icon={<MailIcon className="size-7" />}
    >
      {!sent ? (
        <form
          className="flex flex-col gap-4"
          onSubmit={form.handleSubmit(submit)}
          noValidate
        >
          <div className="grid gap-2">
            <Label htmlFor="recovery-email">Email address</Label>
            <Input
              id="recovery-email"
              type="email"
              autoComplete="email"
              className="h-12 rounded-xl"
              disabled={form.formState.isSubmitting}
              aria-invalid={!!form.formState.errors.email}
              aria-describedby={
                form.formState.errors.email ? "recovery-email-error" : undefined
              }
              {...form.register("email")}
            />
            {form.formState.errors.email ? (
              <p
                id="recovery-email-error"
                className="text-sm text-destructive"
                role="alert"
              >
                {form.formState.errors.email.message}
              </p>
            ) : null}
          </div>
          {SITE_KEY ? (
            <TurnstileWidget
              siteKey={SITE_KEY}
              onToken={setCaptchaToken}
              resetKey={captchaReset}
            />
          ) : null}
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          <Button
            className="h-12 rounded-full"
            type="submit"
            isLoading={form.formState.isSubmitting}
            disabled={form.formState.isSubmitting}
          >
            Send reset link
          </Button>
        </form>
      ) : null}
      <Link
        className={`self-center rounded-sm text-sm font-semibold text-primary ${AUTH_STATUS_FOCUS}`}
        href="/sign-in"
      >
        Back to sign in
      </Link>
    </AuthStatusPage>
  )
}
