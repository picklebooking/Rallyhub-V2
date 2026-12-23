import assert from "node:assert/strict"
import test from "node:test"
import { QueryClient, QueryObserver } from "@tanstack/react-query"
import type { ReservationResponse } from "@workspace/shared"
import { applyReservation } from "./apply-reservation.ts"

const reservation = (hasReceipt: boolean) =>
  ({
    reference: "RH-1",
    proof: { referenceNumber: null, hasReceipt },
  }) as ReservationResponse

/** A mounted reservation query, as on the payment page, using `refetch` for reloads. */
async function mounted(
  refetch: () => Promise<ReservationResponse>,
  body: (client: QueryClient) => Promise<void>
): Promise<void> {
  const client = new QueryClient()
  const queryKey = ["reservation", "RH-1", "user-1"]
  client.setQueryData(queryKey, reservation(false))
  const observer = new QueryObserver(client, {
    queryKey,
    queryFn: refetch,
    retry: false,
    staleTime: Infinity,
  })
  const stop = observer.subscribe(() => {})
  try {
    await body(client)
  } finally {
    stop()
    client.clear()
  }
}
const saved = (client: QueryClient) =>
  client.getQueryData<ReservationResponse>(["reservation", "RH-1", "user-1"])
    ?.proof.hasReceipt

test("a saved receipt shows even when the reload after it fails", () =>
  mounted(
    () => Promise.reject(new Error("offline")),
    async (client) => {
      await applyReservation(client, ["reservation", "RH-1"], reservation(true))
      assert.equal(saved(client), true)
    }
  ))
test("a reload started before the save cannot bring back old proof", () => {
  let calls = 0
  let finishOld: (value: ReservationResponse) => void = () => {}
  return mounted(
    () =>
      ++calls === 1
        ? new Promise((resolve) => (finishOld = resolve))
        : Promise.reject(new Error("offline")),
    async (client) => {
      void client.refetchQueries({ queryKey: ["reservation", "RH-1"] })
      await applyReservation(client, ["reservation", "RH-1"], reservation(true))
      finishOld(reservation(false))
      await new Promise((resolve) => setTimeout(resolve, 5))
      assert.equal(saved(client), true)
    }
  )
})
test("saving still reloads the reservation from the server", () => {
  let calls = 0
  return mounted(
    async () => {
      calls++
      return reservation(true)
    },
    async (client) => {
      await applyReservation(client, ["reservation", "RH-1"], reservation(true))
      assert.equal(calls, 1)
    }
  )
})
