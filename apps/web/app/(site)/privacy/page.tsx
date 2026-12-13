import type { Metadata } from "next"
import { pageMetadata } from "@/lib/site/seo"

import { LegalContact } from "@/components/site/legal/legal-contact"
import { LegalPage, type LegalSection } from "@/components/site/legal/legal-page"
import { LEGAL_LAST_UPDATED } from "@/lib/site/legal"

export const metadata: Metadata = pageMetadata({
  title: "Privacy Policy",
  description: "How RallyHub collects, uses, and protects your personal data.",
  path: "/privacy",
})

const SECTIONS: LegalSection[] = [
  {
    id: "who-we-are",
    title: "Who we are",
    body: (
      <>
        <p>
          RallyHub is a platform for finding and booking pickleball courts and joining Open Play
          sessions in Cebu, Philippines. This policy explains what personal data we collect when you
          use RallyHub, why we collect it, and the choices you have.
        </p>
        <p>
          For questions or requests about your data, contact us at <LegalContact />.
        </p>
      </>
    ),
  },
  {
    id: "data-we-collect",
    title: "Data we collect",
    body: (
      <>
        <p>
          <strong>Account data.</strong> Your name, email address, and profile photo. If you sign in
          with Google, we receive these from your Google account. If you sign up with a password, we
          store a hashed version of it, never the password itself.
        </p>
        <p>
          <strong>Booking data.</strong> The venue, court, date, and time you book, your booking
          reference, Open Play seats you join, and your booking status.
        </p>
        <p>
          <strong>Payment proof.</strong> Many venues accept payment by scanning the venue&apos;s QR
          code. When you do, you may upload a receipt image and enter a payment reference number so
          the venue can confirm your payment. We do not collect or store your card numbers or e-wallet
          credentials. If a venue uses an online payment provider such as PayMongo, the payment is
          processed by that provider under its own terms and privacy policy.
        </p>
        <p>
          <strong>Venue and business data.</strong> If you are a venue owner or staff member: business
          and venue name, address and map location, contact details, opening hours, rates, photos,
          social links, your payment QR code, and your role in the venue.
        </p>
        <p>
          <strong>Technical data.</strong> IP address, browser and device type, and session
          information, which we record to keep your account secure and to prevent abuse.
        </p>
      </>
    ),
  },
  {
    id: "how-we-use-it",
    title: "How we use your data",
    body: (
      <ul>
        <li>Create and secure your account, and verify your email address.</li>
        <li>Process bookings, hold slots while payment is pending, and confirm or reject them.</li>
        <li>Let venues manage their courts, calendars, and bookings.</li>
        <li>Send service emails such as verification links and booking updates.</li>
        <li>Detect fraud, enforce our Terms, and keep the platform reliable.</li>
        <li>Comply with legal obligations.</li>
      </ul>
    ),
  },
  {
    id: "who-we-share-with",
    title: "Who we share it with",
    body: (
      <>
        <p>
          <strong>Venues.</strong> When you book, the venue receives your name, email, and booking
          details, plus any payment proof you submit, so it can honor your booking. For Open Play,
          other players may see your name on a session you joined.
        </p>
        <p>
          <strong>Service providers.</strong> We use trusted providers to run RallyHub: cloud hosting
          and database services, file storage for uploaded images and receipts, transactional email
          delivery, and Google for sign-in. They may process data only to provide their service to us.
        </p>
        <p>
          <strong>Legal reasons.</strong> We may disclose data when required by law or to protect the
          rights and safety of our users and the platform.
        </p>
        <p>We do not sell your personal data.</p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and sessions",
    body: (
      <p>
        We use cookies and similar storage to keep you signed in, remember your theme preference, and
        protect your session. These are needed for the site to work. We do not use advertising
        cookies.
      </p>
    ),
  },
  {
    id: "retention",
    title: "How long we keep data",
    body: (
      <p>
        We keep account data while your account is active. Booking records are kept for as long as
        needed for venue operations, dispute handling, and accounting, even after you stop using
        RallyHub. When you ask us to delete your account, we delete or anonymize your personal data
        unless we must keep some of it by law or to resolve a dispute.
      </p>
    ),
  },
  {
    id: "your-rights",
    title: "Your rights",
    body: (
      <>
        <p>
          Under the Philippine Data Privacy Act of 2012 (Republic Act No. 10173), you have the right
          to be informed, to access your data, to correct it, to object to certain processing, to
          request deletion or blocking of data that is unlawfully held, to data portability, and to
          claim compensation for damages from unlawful processing. You may also complain to the
          National Privacy Commission.
        </p>
        <p>
          To exercise any of these rights, email <LegalContact />. We may ask you to verify your
          identity first.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "Security",
    body: (
      <p>
        We protect your data with measures such as encrypted connections, hashed passwords,
        restricted access, and rate limiting on sign-in. No system is completely secure, so we cannot
        guarantee absolute security. Please use a strong, unique password.
      </p>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: (
      <p>
        RallyHub is not intended for children under 13, and we do not knowingly collect their data.
        If you are under 18, use RallyHub only with a parent or guardian&apos;s permission. If you
        believe a child has given us personal data, contact us and we will delete it.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        We may update this policy as RallyHub changes. We will update the date at the top of this
        page, and for significant changes we will notify you by email or in the app.
      </p>
    ),
  },
]

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      intro="What we collect, why we collect it, and the control you have over it."
      lastUpdated={LEGAL_LAST_UPDATED}
      sections={SECTIONS}
      title="Privacy Policy"
    />
  )
}
