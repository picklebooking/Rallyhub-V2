import type { Transition, Variants } from "framer-motion"

/** Confident deceleration for arrivals; a quicker standard curve for exits. */
const EASE_OUT = [0.22, 1, 0.36, 1] as const
const EASE_STANDARD = [0.4, 0, 0.2, 1] as const

/** Direction-aware step swap: forward slides left, back slides right, with a blur. */
function panelVariants(reduce: boolean): Variants {
  if (reduce)
    return {
      enter: { opacity: 0 },
      center: { opacity: 1, transition: { duration: 0.15 } },
      exit: { opacity: 0, transition: { duration: 0.1 } },
    }
  return {
    enter: (direction: number) => ({
      opacity: 0,
      x: direction * 64,
      scale: 0.985,
      filter: "blur(8px)",
    }),
    center: {
      opacity: 1,
      x: 0,
      scale: 1,
      filter: "blur(0px)",
      transition: {
        duration: 0.64,
        delay: 0.14,
        ease: EASE_OUT,
        delayChildren: 0.22,
        staggerChildren: 0.06,
      },
    },
    exit: (direction: number) => ({
      opacity: 0,
      x: direction * -44,
      scale: 0.98,
      filter: "blur(6px)",
      transition: { duration: 0.3, ease: EASE_STANDARD },
    }),
  }
}

/** Staggered rise for the fields inside a step; inherits enter/center from the panel. */
function riseVariants(reduce: boolean): Variants {
  if (reduce) return { enter: {}, center: {} }
  return {
    enter: { opacity: 0, y: 16 },
    center: { opacity: 1, y: 0, transition: { duration: 0.56, ease: EASE_OUT } },
  }
}

function collapseTransition(reduce: boolean): Transition {
  return reduce ? { duration: 0 } : { duration: 0.45, ease: EASE_OUT }
}

export { collapseTransition, EASE_OUT, EASE_STANDARD, panelVariants, riseVariants }
