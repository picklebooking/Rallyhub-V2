import type { QueryClient, QueryKey } from "@tanstack/react-query"

/**
 * Refetches after a write. TanStack reuses a first load that is still pending,
 * which may have read the list before the write, so that one is cancelled.
 */
export async function refetchFresh(
  client: QueryClient,
  queryKey: QueryKey
): Promise<void> {
  await client.cancelQueries({ queryKey })
  await client.refetchQueries({ queryKey })
}

/**
 * Re-reads when the person comes back to the page. `focus` covers moving between
 * two windows that are both on screen; `visibilitychange` covers tab switches.
 * TanStack's own focus refetch is not used: it reuses a pending request, which
 * may have been sent before a sign-out.
 */
export function refetchOnReturn(
  client: QueryClient,
  queryKey: QueryKey,
  windowTarget: EventTarget,
  documentTarget: EventTarget & { visibilityState?: string }
): () => void {
  const onReturn = (): void => {
    if (documentTarget.visibilityState === "hidden") return
    void refetchFresh(client, queryKey)
  }
  windowTarget.addEventListener("focus", onReturn)
  documentTarget.addEventListener("visibilitychange", onReturn)
  return () => {
    windowTarget.removeEventListener("focus", onReturn)
    documentTarget.removeEventListener("visibilitychange", onReturn)
  }
}
