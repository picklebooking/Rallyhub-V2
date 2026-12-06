"use client"

import { useId } from "react"
import { motion, useReducedMotion } from "framer-motion"

import { EquipmentPicker } from "../equipment-picker"
import { OpenPlayChoice } from "../open-play-choice"
import type { BookingStepProps } from "./types"

/**
 * Step 2 body: optional rentals and the Open Play opt-in. The shell renders
 * the step title, the booking summary and the action bar.
 */
function StepAddons({ ctx }: BookingStepProps): React.JSX.Element {
  const { equipment, flow } = ctx
  const reduced = useReducedMotion() ?? false
  const openPlayHeadingId = useId()
  // A failed stock check stays visible with a retry, so selected rentals are
  // never silently dropped from checkout.
  const showEquipment = equipment.offered || equipment.status === "error"

  return (
    <div className="grid gap-8" data-step="addons">
      {showEquipment ? (
        <EquipmentPicker
          cart={equipment.cart}
          catalog={equipment.catalog}
          disabled={flow.isSubmitting}
          onChange={equipment.setQuantity}
          onRetry={equipment.retry}
          problemId={flow.equipmentProblemId}
          retrying={equipment.query.isFetching}
          status={equipment.status}
        />
      ) : null}
      {flow.allowOpenPlay ? (
        <motion.section
          animate={{ opacity: 1, y: 0 }}
          aria-labelledby={openPlayHeadingId}
          className="grid gap-3"
          initial={reduced ? false : { opacity: 0, y: 14 }}
          transition={{
            duration: 0.4,
            ease: [0.22, 1, 0.36, 1],
            delay: showEquipment ? 0.12 : 0,
          }}
        >
          <h2
            className="font-heading text-lg font-semibold"
            id={openPlayHeadingId}
          >
            Make it a game
          </h2>
          <OpenPlayChoice
            checked={flow.openPlay}
            disabled={flow.isSubmitting}
            onChange={flow.setOpenPlay}
          />
        </motion.section>
      ) : null}
    </div>
  )
}

export { StepAddons }
