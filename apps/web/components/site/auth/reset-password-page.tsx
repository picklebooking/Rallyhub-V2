"use client"

import { useState } from "react"
import Link from "next/link"
import { KeyRoundIcon, MailXIcon, CheckIcon } from "lucide-react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { AuthStatusPage } from "./auth-status-page"
import { authClient } from "@/lib/auth/auth-client"
import { resetPasswordSchema } from "@/lib/validations/auth"

export function ResetPasswordPage({
  token,
  invalid,
}: {
  token?: string
  invalid: boolean
}) {
  const [invalidLink, setInvalidLink] = useState(invalid || !token)
  const [complete, setComplete] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<{ password: string }>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "" },
  })
  async function submit({ password }: { password: string }) {
    if (!token) return
    setError(null)
    try {
      const result = await authClient.resetPassword({
        token,
        newPassword: password,
      })
      if (result.error) {
        if (result.error.code === "INVALID_TOKEN") setInvalidLink(true)
        else setError("Couldn't reset your password. Try again.")
      } else setComplete(true)
    } catch {
      setError("Couldn't reset your password. Try again.")
    }
  }
  if (invalidLink)
    return (
      <AuthStatusPage
        title="That link didn't work"
        description="This password reset link is invalid, expired or already used. Request a new one to try again."
        icon={<MailXIcon className="size-7" />}
      >
        <Button asChild className="h-12 rounded-full">
          <Link href="/forgot-password">Request a new link</Link>
        </Button>
      </AuthStatusPage>
    )
  if (complete)
    return (
      <AuthStatusPage
        title="Password updated"
        description="Your new password is ready. Sign in to continue."
        icon={<CheckIcon className="size-7" />}
      >
        <Button asChild className="h-12 rounded-full">
          <Link href="/sign-in">Sign in</Link>
        </Button>
      </AuthStatusPage>
    )
  return (
    <AuthStatusPage
      title="Choose a new password"
      description="Use between 8 and 128 characters."
      icon={<KeyRoundIcon className="size-7" />}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={form.handleSubmit(submit)}
        noValidate
      >
        <div className="grid gap-2">
          <Label htmlFor="new-password">New password</Label>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            className="h-12 rounded-xl"
            disabled={form.formState.isSubmitting}
            aria-invalid={!!form.formState.errors.password}
            aria-describedby={
              form.formState.errors.password ? "new-password-error" : undefined
            }
            {...form.register("password")}
          />
          {form.formState.errors.password ? (
            <p
              className="text-sm text-destructive"
              role="alert"
              id="new-password-error"
            >
              {form.formState.errors.password.message}
            </p>
          ) : null}
        </div>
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
          Update password
        </Button>
      </form>
    </AuthStatusPage>
  )
}
