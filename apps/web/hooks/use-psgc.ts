"use client"

import { useEffect, useState } from "react"

import { loadPsgc, type PsgcData } from "@/lib/ph/psgc"

/** The PSGC dataset, or null while its chunk loads. Failures leave it null. */
function usePsgc(): PsgcData | null {
  const [data, setData] = useState<PsgcData | null>(null)
  useEffect(() => {
    let active = true
    loadPsgc().then(
      (loaded) => {
        if (active) setData(loaded)
      },
      () => {}
    )
    return () => {
      active = false
    }
  }, [])
  return data
}

export { usePsgc }
