"use client"

import { useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { PlusIcon } from "lucide-react"

import { cn } from "@workspace/ui/lib/utils"

import { Reveal } from "@/components/site/home/reveal"

const QUESTIONS = [
  [
    "Who receives the payment?",
    "You do. Players pay your QR directly, then upload proof for you to confirm.",
  ],
  [
    "Do players need an account?",
    "Yes, one RallyHub account. It works at every venue.",
  ],
  [
    "Can some courts cost more?",
    "Yes. Mark a court premium and give it its own day and evening rate.",
  ],
  [
    "Can my staff use it?",
    "Yes. Invite them by email, to one venue or your whole business.",
  ],
  [
    "What if we need to close for a day?",
    "Pause online bookings, or close the courts you need.",
  ],
] as const

function Faq(): React.JSX.Element {
  const [open, setOpen] = useState(0)
  return (
    <section
      className="mx-auto grid max-w-[1180px] scroll-mt-20 gap-8 px-4 py-10 md:grid-cols-[1fr_2fr] md:px-8 md:py-16"
      id="faq"
    >
      <Reveal>
        <h2 className="font-heading text-[clamp(28px,3.6vw,42px)] leading-[1.15] font-semibold tracking-[-0.02em]">
          Questions owners ask.
        </h2>
      </Reveal>
      <div>
        {QUESTIONS.map(([question, answer], index) => {
          const expanded = index === open
          return (
            <Reveal className="border-b border-border" key={question}>
              <h3>
                <button
                  aria-controls={`faq-${index}`}
                  aria-expanded={expanded}
                  className="flex min-h-14 w-full items-center justify-between gap-4 py-4 text-left text-lg font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  onClick={() => setOpen(expanded ? -1 : index)}
                  type="button"
                >
                  {question}
                  <PlusIcon
                    aria-hidden="true"
                    className={cn(
                      "size-5 shrink-0 transition-transform duration-300",
                      expanded && "rotate-45"
                    )}
                  />
                </button>
              </h3>
              <div id={`faq-${index}`}>
                <AnimatePresence initial={false}>
                  {expanded ? (
                    <motion.p
                      animate={{ height: "auto", opacity: 1 }}
                      className="overflow-hidden text-muted-foreground"
                      exit={{ height: 0, opacity: 0 }}
                      initial={{ height: 0, opacity: 0 }}
                    >
                      <span className="block pb-5">{answer}</span>
                    </motion.p>
                  ) : null}
                </AnimatePresence>
              </div>
            </Reveal>
          )
        })}
      </div>
    </section>
  )
}

export { Faq }
