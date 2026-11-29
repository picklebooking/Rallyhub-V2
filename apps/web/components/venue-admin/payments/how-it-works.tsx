const STEPS = [
  ["Player reserves", "Their slots are held for 30 minutes."],
  ["Player pays your QR", "Then taps I've paid and adds a receipt or reference number."],
  ["You check your account", "Open the reservation, compare the amount, and confirm."],
  ["Slots lock in", "Confirm to book the court, or reject with a reason."],
] as const

function HowPaymentsWork() {
  return (
    <section
      aria-labelledby="how-heading"
      className="rounded-[24px] border border-border bg-card p-5 md:p-6"
    >
      <h2
        className="font-heading text-xl font-semibold tracking-[-0.02em]"
        id="how-heading"
      >
        How payments work
      </h2>
      <ol className="mt-4 space-y-4">
        {STEPS.map(([title, body], index) => (
          <li className="flex gap-3" key={title}>
            <span
              aria-hidden="true"
              className="grid size-7 shrink-0 place-items-center rounded-full bg-blue-soft text-sm font-semibold text-blue-soft-foreground"
            >
              {index + 1}
            </span>
            <span>
              <span className="block font-semibold">{title}</span>
              <span className="block text-sm text-muted-foreground">{body}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}

export { HowPaymentsWork }
