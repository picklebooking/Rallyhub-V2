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
