import { safeReturnTo } from "./safe-return-to.ts"

type GoogleSignInOptions = {
  callbackURL: string
  provider: "google"
}

type GoogleSignInResult = {
  error?: {
    message?: string | null
  } | null
}

type GoogleSignIn = (
  options: GoogleSignInOptions
) => Promise<GoogleSignInResult>

function startGoogleSignIn(signIn: GoogleSignIn, returnTo?: string | null) {
  return signIn({
    provider: "google",
    callbackURL: safeReturnTo(returnTo) ?? "/dashboard",
  })
}

export { startGoogleSignIn }
