import { toast } from "sonner"

import { getOpenPlayManage } from "@/lib/api/open-play"

async function joinLink(bookingId: string): Promise<string> {
  const { joinToken } = await getOpenPlayManage(bookingId)
  if (!joinToken) throw new Error("This game has no invite link.")
  return `${window.location.origin}/open-play/join/${joinToken}`
}

/** Fetches the link on demand, so tokens never sit in list data. */
async function copyGameLink(bookingId: string): Promise<void> {
  try {
    const link = joinLink(bookingId)
    // Safari only allows a clipboard write started inside the click, so hand
    // it the pending text rather than awaiting first.
    if (typeof ClipboardItem === "undefined")
      await navigator.clipboard.writeText(await link)
    else
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": link.then(
            (text) => new Blob([text], { type: "text/plain" })
          ),
        }),
      ])
    toast.success("Game invite link copied")
  } catch {
    toast.error("Couldn’t copy the game link.")
  }
}

export { copyGameLink }
