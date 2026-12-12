import type { Metadata } from "next"
import { pageMetadata } from "@/lib/site/seo"

import { LegalContact } from "@/components/site/legal/legal-contact"
import { LegalPage, type LegalSection } from "@/components/site/legal/legal-page"
import { LEGAL_LAST_UPDATED } from "@/lib/site/legal"

export const metadata: Metadata = pageMetadata({
  title: "Terms of Service",
  description: "The rules for using RallyHub as a player or venue.",
  path: "/terms",
})

const SECTIONS: LegalSection[] = [
  {
    id: "acceptance",
    title: "Accepting these terms",
    body: (
      <p>
        By creating an account or using RallyHub, you agree to these Terms and to our Privacy
        Policy. If you do not agree, do not use RallyHub. You must be at least 18, or have a parent
        or guardian&apos;s permission to use RallyHub on your behalf.
      </p>
    ),
  },
  {
    id: "what-rallyhub-is",
    title: "What RallyHub is",
    body: (
      <p>
        RallyHub is a platform that connects players with pickleball venues. <strong>RallyHub does
        not own or operate the venues.</strong> Each venue sets its own courts, rates, hours, house
        rules, and policies, and is responsible for its facilities. Your booking is an arrangement
        between you and the venue.
      </p>
    ),
  },
  {
    id: "accounts",
    title: "Your account",
    body: (
      <>
        <p>
          Give accurate information and keep your sign-in details secure. You are responsible for
          activity on your account. Tell us promptly if you think someone else has accessed it.
        </p>
        <p>
          Venue owner accounts are created by invitation. Owners are responsible for the staff they
          add and for what those staff do on the platform.
        </p>
      </>
    ),
  },
  {
    id: "bookings",
    title: "Bookings and payments",
    body: (
      <>
        <p>
          When you reserve a slot, we hold it for a limited time while you pay. If payment is not
          submitted before the hold expires, the slot is released.
        </p>
        <p>
          Most venues take payment directly, for example by scanning the venue&apos;s QR code and
          uploading proof of payment. A booking is confirmed only when the venue reviews and accepts
          your payment. The venue may reject a booking, for example if the payment cannot be
          verified, and will give a reason.
        </p>
        <p>
          Payments to a venue are made to the venue, not to RallyHub. Prices are shown in Philippine
          pesos. RallyHub is not a party to the payment and is not responsible for its handling.
        </p>
      </>
    ),
  },
  {
    id: "cancellations",
    title: "Cancellations and refunds",
    body: (
      <p>
        Cancellation, rescheduling, no-show, and refund rules are set by each venue and may be shown
        on the venue&apos;s page or in its booking waiver. Contact the venue directly about refunds.
        If a venue cancels or closes a court you booked, it is responsible for rebooking you or
        refunding you.
      </p>
    ),
  },
  {
    id: "venue-terms",
    title: "Terms for venues",
    body: (
      <>
        <p>If you list a venue on RallyHub, you agree to:</p>
        <ul>
          <li>Keep your listing, rates, hours, photos, and payment details accurate and current.</li>
          <li>Honor confirmed bookings, or refund and notify affected players if you cannot.</li>
          <li>Review submitted payments promptly and fairly.</li>
          <li>
            Hold all permits and insurance required to operate, and keep your facility reasonably
            safe.
          </li>
          <li>Use player data only to fulfill bookings and run your venue.</li>
        </ul>
        <p>
          Your acceptance of these venue terms is recorded with the date and version, and RallyHub
          may contact you about your venue.
        </p>
      </>
    ),
  },
  {
    id: "acceptable-use",
    title: "Acceptable use",
    body: (
      <>
        <p>Do not:</p>
        <ul>
          <li>Make false bookings, hold slots you do not intend to use, or submit forged payment proof.</li>
          <li>Use RallyHub to harass others or break the law.</li>
          <li>Scrape the platform, probe it for weaknesses, or interfere with how it works.</li>
          <li>Access another person&apos;s account or venue data.</li>
        </ul>
        <p>We may suspend or remove accounts that break these rules.</p>
      </>
    ),
  },
  {
    id: "content",
    title: "Content you upload",
    body: (
      <p>
        You keep ownership of photos, logos, descriptions, and other content you upload. You give
        RallyHub a non-exclusive license to host and display it to operate and promote the platform.
        You confirm that you have the right to upload it and that it does not infringe anyone
        else&apos;s rights.
      </p>
    ),
  },
  {
    id: "play-at-your-own-risk",
    title: "Playing at your own risk",
    body: (
      <p>
        Pickleball is a physical activity, and injury is possible. You play at your own risk and
        should follow the venue&apos;s rules and waiver. RallyHub does not supervise play and is not
        responsible for injuries, loss, or damage at a venue.
      </p>
    ),
  },
  {
    id: "disclaimers",
    title: "Disclaimers and liability",
    body: (
      <>
        <p>
          RallyHub is provided &quot;as is&quot; and &quot;as available.&quot; We work to keep it
          running and accurate, but we do not guarantee uninterrupted service or that venue
          information is always correct.
        </p>
        <p>
          To the extent the law allows, RallyHub is not liable for indirect or consequential losses,
          for disputes between players and venues, or for anything a venue does or fails to do. Our
          total liability to you for any claim is limited to the amount you paid through RallyHub in
          the three months before the claim, or PHP 1,000, whichever is greater. Nothing here limits
          liability that cannot be limited by law.
        </p>
      </>
    ),
  },
  {
    id: "termination",
    title: "Suspension and termination",
    body: (
      <p>
        You can stop using RallyHub and ask us to delete your account at any time. We may suspend or
        end access if you break these Terms or put the platform or other users at risk. Sections that
        by nature should survive termination, such as liability limits, will continue to apply.
      </p>
    ),
  },
  {
    id: "governing-law",
    title: "Governing law",
    body: (
      <p>
        These Terms are governed by the laws of the Republic of the Philippines. Disputes will be
        brought in the courts of Cebu City, unless the law gives you the right to bring a claim
        elsewhere.
      </p>
    ),
  },
  {
    id: "changes-contact",
    title: "Changes and contact",
    body: (
      <>
        <p>
          We may update these Terms. We will change the date at the top of this page, and if the
          change is significant we will notify you. Continuing to use RallyHub after a change means
          you accept it.
        </p>
        <p>
          Questions about these Terms? Contact us at <LegalContact />.
        </p>
      </>
    ),
  },
]

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      intro="The rules for using RallyHub as a player or as a venue."
      lastUpdated={LEGAL_LAST_UPDATED}
      sections={SECTIONS}
      title="Terms of Service"
    />
  )
}
