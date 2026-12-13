import assert from "node:assert/strict"
import test from "node:test"
import { QueryClient, QueryObserver } from "@tanstack/react-query"
import { refetchFresh } from "./refetch-fresh.ts"

test("a refresh during the first load returns data read after the refresh", async () => {
  const client = new QueryClient()
  const releases: ((value: string) => void)[] = []
  const queryKey = ["invites"]
  const observer = new QueryObserver(client, {
    queryKey,
    queryFn: () => new Promise<string>((resolve) => releases.push(resolve)),
  })
  const stop = observer.subscribe(() => {})

  const refreshed = refetchFresh(client, queryKey)
  await new Promise((resolve) => setTimeout(resolve, 0))
  assert.equal(releases.length, 2, "a second request is sent")
  releases[0]?.("old list")
  releases[1]?.("new list")
  await refreshed

  assert.equal(client.getQueryData(queryKey), "new list")
  stop()
  client.clear()
})
