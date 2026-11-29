import assert from "node:assert/strict"
import test from "node:test"
import { uploadFileToUrl } from "./upload-file.ts"
const file = new File(["image"], "receipt.png", { type: "image/png" })
test("upload sends one PUT with image content type and credentials omitted", async () => {
  const original = globalThis.fetch
  let calls = 0
  let options: RequestInit | undefined
  globalThis.fetch = async (_input, init) => {
    calls++
    options = init
    return new Response("", { status: 200 })
  }
  try {
    await uploadFileToUrl("https://uploads.example.test/signed", file)
    assert.equal(calls, 1)
    assert.equal(options?.method, "PUT")
    assert.equal(options?.credentials, "omit")
    assert.equal(options?.body, file)
    assert.equal(new Headers(options?.headers).get("Content-Type"), "image/png")
  } finally {
    globalThis.fetch = original
  }
})
test("network and HTTP failures show a recovery message without automatic retry", async () => {
  const original = globalThis.fetch
  try {
    for (const networkFailure of [true, false]) {
      let calls = 0
      globalThis.fetch = async () => {
        calls++
        if (networkFailure) throw new TypeError("Failed to fetch")
        return new Response("", { status: 403 })
      }
      await assert.rejects(
        uploadFileToUrl("https://uploads.example.test/signed", file),
        /Upload failed\. Please try uploading the image again\./
      )
      assert.equal(calls, 1)
    }
  } finally {
    globalThis.fetch = original
  }
})
