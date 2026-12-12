"use client"

import { useState } from "react"
import { EyeIcon, EyeOffIcon } from "lucide-react"
import { AnimatePresence, motion } from "framer-motion"
import { useForm } from "react-hook-form"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"

import { authClient } from "@/lib/auth/auth-client"
import { safeReturnTo } from "@/lib/auth/safe-return-to"
import { startGoogleSignIn } from "@/lib/auth/google-oauth"
import { verificationCallbackURL } from "@/lib/auth/email-verification"
import { TurnstileWidget } from "@/components/auth/turnstile-widget"
import { signInSchema, signUpSchema } from "@/lib/validations/auth"

type AuthFormProps = {
  mode: "sign-in" | "sign-up"
  /** Sign-up submit label; the role picker switches it. */
  submitLabel?: string
  returnTo?: string | null
  /** Sign-up only: called with the email instead of redirecting. */
  onSignedUp?: (email: string) => void
}

const TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || null

type AuthFormValues = {
  email: string
  name: string
  password: string
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 8 3l5.7-5.7C34.5 6 29.5 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.7-.4-3.5Z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.6 15.9 18.9 13 24 13c3.1 0 5.8 1.1 8 3l5.7-5.7C34.5 6 29.5 4 24 4c-7.5 0-14 4.2-17.7 10.7Z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.4 0 10.3-1.9 14-5.6l-6.5-5.4c-2 1.5-4.6 2.4-7.5 2.4-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.9 39.7 16.4 44 24 44Z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.2 4.2-4.1 5.6l6.5 5.4C41.2 35.9 44 30.4 44 24c0-1.3-.1-2.7-.4-3.5Z"
      />
    </svg>
  )
}

function AuthForm({ mode, submitLabel, returnTo, onSignedUp }: AuthFormProps) {
  const router = useRouter()
  const [googleIsPending, setGoogleIsPending] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [captchaResetKey, setCaptchaResetKey] = useState(0)
  const isSignUp = mode === "sign-up"
  const form = useForm<AuthFormValues>({
    defaultValues: { name: "", email: "", password: "" },
  })

  async function onSubmit(values: AuthFormValues) {
    setServerError(null)
    const validation = (isSignUp ? signUpSchema : signInSchema).safeParse(
      values
    )

    if (!validation.success) {
      for (const issue of validation.error.issues) {
        const field = issue.path[0]
        if (field === "email" || field === "name" || field === "password") {
          form.setError(field, { message: issue.message })
        }
      }
      return
    }

    if (TURNSTILE_SITE_KEY && !captchaToken) {
      setServerError("Please wait for the security check to finish.")
      return
    }

    const fetchOptions = captchaToken
      ? { headers: { "x-captcha-response": captchaToken } }
      : undefined
    const result = isSignUp
      ? await authClient.signUp.email({
          name: values.name,
          email: values.email,
          password: values.password,
          callbackURL: verificationCallbackURL(returnTo),
          fetchOptions,
        })
      : await authClient.signIn.email({
          email: values.email,
          password: values.password,
          fetchOptions,
        })

    if (result.error) {
      setServerError(result.error.message ?? "Authentication failed.")
      // A Turnstile token is single-use, so get a fresh one for the retry.
      if (TURNSTILE_SITE_KEY) setCaptchaResetKey((key) => key + 1)
      return
    }

    if (isSignUp && onSignedUp) {
      // The account exists and is signed in; the page shows "check your inbox".
      onSignedUp(values.email)
      router.refresh()
      return
    }

    router.replace(safeReturnTo(returnTo) ?? "/dashboard")
    router.refresh()
  }

  async function handleGoogleSignIn() {
    setGoogleIsPending(true)
    setServerError(null)

    const result = await startGoogleSignIn(authClient.signIn.social, returnTo)

    if (result.error) {
      setServerError(result.error.message ?? "Unable to continue with Google.")
      setGoogleIsPending(false)
    }
  }

  const fields = isSignUp
    ? [
        { id: "name", label: "Full name", type: "text" },
        { id: "email", label: "Email", type: "email" },
        { id: "password", label: "Password", type: "password" },
      ]
    : [
        { id: "email", label: "Email", type: "email" },
        { id: "password", label: "Password", type: "password" },
      ]

  // Board heights (input content-box + 2px border): phone 56, desktop sign-in 54, sign-up 52.
  const fieldHeight = isSignUp
    ? "h-14 min-[860px]:h-[52px]"
    : "h-14 min-[860px]:h-[54px]"
  const fieldPlaceholders: Record<string, string> = {
    name: "Juan Dela Cruz",
    email: "you@example.com",
    password: isSignUp ? "At least 8 characters" : "Enter your password",
  }

  return (
    <form
      className={`flex flex-col gap-[18px] ${isSignUp ? "min-[860px]:gap-[22px]" : "min-[860px]:gap-6"}`}
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
    >
      <Button
        className="h-[54px] w-full gap-2.5 rounded-2xl border-input bg-background text-[15px] font-semibold text-foreground hover:bg-muted min-[860px]:h-[52px] min-[860px]:rounded-[14px]"
        disabled={form.formState.isSubmitting}
        isLoading={googleIsPending}
        onClick={handleGoogleSignIn}
        type="button"
        variant="outline"
      >
        {googleIsPending ? null : <GoogleIcon className="size-[18px]" />}
        {googleIsPending
          ? "Connecting to Google…"
          : isSignUp
            ? "Sign up with Google"
            : "Continue with Google"}
      </Button>
      <div
        className="flex items-center gap-3 text-[13px] text-faint-foreground"
        aria-hidden="true"
      >
        <span className="h-px flex-1 bg-border" />
        {isSignUp ? "or" : "or with email"}
        <span className="h-px flex-1 bg-border" />
      </div>
      <div
        className={`flex flex-col gap-3.5 ${isSignUp ? "" : "min-[860px]:gap-4"}`}
      >
        {fields.map((field) => {
          const fieldName = field.id as keyof AuthFormValues
          const error = form.formState.errors[fieldName]?.message
          const isPassword = field.id === "password"
          const inputType = isPassword && showPassword ? "text" : field.type

          return (
            <div className="flex flex-col gap-2" key={field.id}>
              <Label className="text-sm font-semibold" htmlFor={field.id}>
                {field.label}
              </Label>
              <div className="relative">
                <Input
                  id={field.id}
                  type={inputType}
                  placeholder={fieldPlaceholders[field.id]}
                  autoComplete={
                    field.id === "password"
                      ? isSignUp
                        ? "new-password"
                        : "current-password"
                      : field.id
                  }
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? `${field.id}-error` : undefined}
                  className={`${fieldHeight} rounded-2xl border-input bg-background px-4 text-base font-medium min-[860px]:rounded-[14px] min-[860px]:text-[15px] ${isPassword ? "pr-12" : ""}`}
                  {...form.register(fieldName)}
                />
                {isPassword ? (
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute top-1/2 right-1 grid size-11 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {showPassword ? (
                      <EyeOffIcon className="size-4" />
                    ) : (
                      <EyeIcon className="size-4" />
                    )}
                  </button>
                ) : null}
              </div>
              <AnimatePresence>
                {error ? (
                  <motion.p
                    initial={{ opacity: 0, y: -4, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: "auto" }}
                    exit={{ opacity: 0, y: -4, height: 0 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="text-sm text-destructive"
                    id={`${field.id}-error`}
                  >
                    {error}
                  </motion.p>
                ) : null}
              </AnimatePresence>
            </div>
          )
        })}
      </div>
      {!isSignUp ? (
        <Link
          className="self-end rounded-sm text-sm font-semibold text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          href="/forgot-password"
        >
          Forgot password?
        </Link>
      ) : null}
      <AnimatePresence>
        {serverError ? (
          <motion.p
            initial={{ opacity: 0, y: -4, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -4, height: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="text-sm text-destructive"
            role="alert"
          >
            {serverError}
          </motion.p>
        ) : null}
      </AnimatePresence>
      {TURNSTILE_SITE_KEY ? (
        <TurnstileWidget
          onToken={setCaptchaToken}
          resetKey={captchaResetKey}
          siteKey={TURNSTILE_SITE_KEY}
        />
      ) : null}
      <Button
        className={`h-14 w-full rounded-full border-transparent text-base font-bold shadow-none hover:border-transparent min-[860px]:h-[54px] ${
          isSignUp
            ? "bg-ball text-ball-foreground hover:bg-ball/90"
            : "bg-primary text-primary-foreground hover:bg-primary/90"
        }`}
        disabled={Boolean(TURNSTILE_SITE_KEY) && !captchaToken}
        isLoading={form.formState.isSubmitting}
        type="submit"
      >
        {form.formState.isSubmitting
          ? "Please wait…"
          : isSignUp
            ? (submitLabel ?? "Create account")
            : "Sign in"}
      </Button>
      {isSignUp ? (
        <p className="text-center text-xs text-muted-foreground">
          By continuing, you agree to the{" "}
          <Link
            className="font-medium text-foreground underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            href="/terms"
          >
            Terms
          </Link>{" "}
          and{" "}
          <Link
            className="font-medium text-foreground underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            href="/privacy"
          >
            Privacy Policy
          </Link>
          .
        </p>
      ) : null}
    </form>
  )
}

export { AuthForm }
