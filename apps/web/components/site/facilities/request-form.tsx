"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import { AnimatePresence, motion } from "framer-motion"
import { CheckIcon } from "lucide-react"
import { useForm } from "react-hook-form"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"

import { Reveal } from "@/components/site/home/reveal"
import { FormField } from "@/components/venue-admin/ui"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { createVenueRequest } from "@/lib/api/venue-requests"
import {
  toVenueRequest,
  venueRequestDefaults,
  venueRequestSchema,
  type VenueRequestValues,
} from "@/lib/validations/venue-request"

const FIELDS = [
  { name: "venueName", label: "Venue name", autoComplete: "organization" },
  { name: "city", label: "City", autoComplete: "address-level2" },
  { name: "courtCount", label: "Number of courts", inputMode: "numeric" },
  { name: "socialPage", label: "Facebook or Instagram page" },
  { name: "contactName", label: "Your name", autoComplete: "name" },
  { name: "email", label: "Email", autoComplete: "email", type: "email" },
] as const

const SWAP = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -16 },
}

function RequestForm(): React.JSX.Element {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<VenueRequestValues>({
    resolver: zodResolver(venueRequestSchema),
    defaultValues: venueRequestDefaults,
  })
  const send = useMutation({ mutationFn: createVenueRequest, retry: false })

  return (
    <section
      className="mx-auto max-w-[1180px] scroll-mt-20 px-4 py-10 md:px-8 md:py-16"
      id="request"
    >
      <Reveal
        className="grid gap-9 rounded-[32px] bg-ink-band p-5 text-hero-foreground md:p-14 lg:grid-cols-[1fr_1.4fr]"
        variant="scale"
      >
        <div>
          <h2 className="font-heading text-[clamp(28px,3.6vw,42px)] leading-[1.15] font-semibold tracking-[-0.02em]">
            Put your courts online.
          </h2>
          <p className="mt-3 text-hero-muted">
            Send your details and we’ll get in touch about an invite.
          </p>
        </div>
        <div className="rounded-3xl bg-card p-4 text-foreground md:p-7">
          <AnimatePresence initial={false} mode="wait">
            {send.isSuccess ? (
              <motion.div
                className="flex flex-col items-start gap-3 py-6"
                key="sent"
                role="status"
                {...SWAP}
              >
                <span className="grid size-12 place-items-center rounded-full bg-ball text-ball-foreground">
                  <CheckIcon aria-hidden="true" />
                </span>
                <h3 className="font-heading text-2xl font-semibold">
                  Request sent.
                </h3>
                <p className="text-muted-foreground">
                  We’ll email you about your invite.
                </p>
                <Button
                  className="min-h-11 rounded-full px-5"
                  onClick={() => {
                    reset()
                    send.reset()
                  }}
                  type="button"
                  variant="outline"
                >
                  Send another
                </Button>
              </motion.div>
            ) : (
              <motion.form
                className="grid gap-4 sm:grid-cols-2"
                key="form"
                noValidate
                onSubmit={handleSubmit((values) =>
                  send.mutate(toVenueRequest(values))
                )}
                {...SWAP}
              >
                {FIELDS.map(({ name, label, ...input }) => (
                  <FormField
                    error={errors[name]?.message}
                    htmlFor={`request-${name}`}
                    key={name}
                    label={label}
                  >
                    <Input
                      aria-describedby={
                        errors[name] ? `request-${name}-error` : undefined
                      }
                      aria-invalid={!!errors[name]}
                      className="h-12 rounded-xl text-base"
                      id={`request-${name}`}
                      {...input}
                      {...register(name)}
                    />
                  </FormField>
                ))}
                {/* Honeypot: off screen and out of the tab order; only bots fill it. */}
                <input
                  aria-hidden="true"
                  autoComplete="off"
                  className="absolute -left-[9999px]"
                  tabIndex={-1}
                  {...register("website")}
                />
                {send.isError ? (
                  <p className="text-sm text-bad sm:col-span-2" role="alert">
                    {getApiErrorMessage(
                      send.error,
                      "Couldn’t send that. Please try again."
                    )}
                  </p>
                ) : null}
                <Button
                  className="min-h-13 rounded-full bg-ball text-base font-semibold text-ball-foreground hover:bg-ball/90 sm:col-span-2"
                  isLoading={send.isPending}
                  type="submit"
                >
                  {send.isPending ? "Sending…" : "Request access"}
                </Button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </Reveal>
    </section>
  )
}

export { RequestForm }
