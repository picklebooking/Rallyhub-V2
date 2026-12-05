import { LEGAL_CONTACT_EMAIL } from "@/lib/site/legal"

function LegalContact() {
  return <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>{LEGAL_CONTACT_EMAIL}</a>
}

export { LegalContact }
