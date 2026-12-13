import "server-only"

import { isAxiosError } from "axios"
import { cookies } from "next/headers"
import { notFound, redirect } from "next/navigation"
import type { PlatformAccessResponse } from "@workspace/shared"

import { serverApiClient } from "@/lib/server-api"

/** 401 goes to sign-in; anyone else who is not an admin gets the 404 page. */
async function requirePlatformAdmin(): Promise<void> {
  const cookieHeader = (await cookies()).toString()
  let access: PlatformAccessResponse | null = null
  try {
    const response = await serverApiClient.get<PlatformAccessResponse>(
      "/v1/me/platform-access",
      { headers: cookieHeader ? { Cookie: cookieHeader } : undefined }
    )
    access = response.data
  } catch (error: unknown) {
    if (!(isAxiosError(error) && error.response?.status === 401)) throw error
  }

  if (!access) redirect("/sign-in")
  if (!access.isPlatformAdmin) notFound()
}

export { requirePlatformAdmin }
