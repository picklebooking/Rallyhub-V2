/** One PUT only. No session credentials or automatic upload retries. */
export async function uploadFileToUrl(
  uploadUrl: string,
  file: File
): Promise<void> {
  try {
    const response = await fetch(uploadUrl, {
      method: "PUT",
      body: file,
      headers: { "Content-Type": file.type },
      credentials: "omit",
    })
    if (response.ok) return
  } catch {
    /* Network/CORS failure: show the same actionable copy as HTTP failures. */
  }
  throw new Error("Upload failed. Please try uploading the image again.")
}
