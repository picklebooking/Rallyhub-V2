import assert from "node:assert/strict"
import test from "node:test"
import { QueryClient, QueryObserver } from "@tanstack/react-query"
import { refetchFresh, refetchOnReturn } from "./refetch-fresh.ts"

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

for (const event of ["focus", "visibilitychange"]) {
  test(`${event} does not reuse a request sent before you left`, async () => {
    const client = new QueryClient()
    const releases: ((value: string) => void)[] = []
    const queryKey = ["invites"]
    client.setQueryData(queryKey, "cached")
    const observer = new QueryObserver(client, {
      queryKey,
      queryFn: () => new Promise<string>((resolve) => releases.push(resolve)),
      staleTime: Infinity,
    })
    const stop = observer.subscribe(() => {})
    const page = new EventTarget()
    const unwatch = refetchOnReturn(client, queryKey, page, page)

    void client.refetchQueries({ queryKey })
    page.dispatchEvent(new Event(event))
    await new Promise((resolve) => setTimeout(resolve, 0))
    assert.equal(releases.length, 2, "a second request is sent")
    releases[0]?.("read while signed in")
    releases[1]?.("read after returning")
    await new Promise((resolve) => setTimeout(resolve, 0))

    assert.equal(client.getQueryData(queryKey), "read after returning")
    unwatch()
    stop()
    client.clear()
  })
}
