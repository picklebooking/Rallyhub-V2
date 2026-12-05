"use client"

import { motion } from "framer-motion"

import { PickleballLoader } from "@/components/loading/global-loading-indicator"

export default function Loading() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-background px-6 text-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
        className="flex flex-col items-center gap-4"
      >
        <PickleballLoader />
        <p className="text-sm font-medium tracking-wide text-muted-foreground uppercase">
          Loading
        </p>
      </motion.div>
    </div>
  )
}
