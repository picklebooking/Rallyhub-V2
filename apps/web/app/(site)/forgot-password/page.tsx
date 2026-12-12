import type { Metadata } from "next"
import { ForgotPasswordPage } from "@/components/site/auth/forgot-password-page"

export const metadata: Metadata = {
  title: "Forgot password",
  robots: { index: false, follow: false },
}

export default function Page() {
  return <ForgotPasswordPage />
}
