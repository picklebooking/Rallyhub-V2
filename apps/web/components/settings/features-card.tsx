import {
  SectionBody,
  SectionCard,
  SectionHeader,
  ToggleRow,
} from "@/components/venue-admin/ui"

type Feature = { title: string; description: string }

const FEATURES: readonly Feature[] = [
  {
    title: "Membership discounts",
    description: "Let members with a valid code book at tier prices.",
  },
  {
    title: "Equipment rental",
    description: "Offer paddles and balls as add-ons at checkout.",
  },
  {
    title: "Organizer pay tracking",
    description: "Track court dues from organizers who create Open Play.",
  },
  {
    title: "Auto-approve organizer requests",
    description:
      "Approve organizers automatically. You are notified and can remove anyone.",
  },
  {
    title: "Allow organizer hosting",
    description:
      "Approved organizers can host Open Play and events here. Turn off to pause new ones.",
  },
  {
    title: "Coaching module",
    description:
      "Let coaches affiliate with your venue and players book lessons.",
  },
  {
    title: "Exclusive booking",
    description: "Restrict bookings to a whitelist of members.",
  },
  {
    title: "Show court fee on internal bookings",
    description:
      "Hide or show the fee line in booking details. Revenue is unchanged.",
  },
  {
    title: "Booking rescheduling",
    description: "Let players move a confirmed booking before a cutoff time.",
  },
]

/** Venue feature switches. None are backed yet, so every switch is off and shows "Coming soon". */
function FeaturesCard(): React.JSX.Element {
  return (
    <SectionCard aria-labelledby="ft-h" id="features">
      <SectionHeader
        description="Turn optional modules on or off for this venue."
        id="ft-h"
        title="Features and options"
      />
      <SectionBody className="divide-y divide-border py-2">
        {FEATURES.map((feature) => (
          <ToggleRow
            checked={false}
            comingSoon
            description={feature.description}
            key={feature.title}
            onCheckedChange={() => undefined}
            title={feature.title}
          />
        ))}
      </SectionBody>
    </SectionCard>
  )
}

export { FeaturesCard }
