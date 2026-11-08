/**
 * PLACEHOLDER DATA. Copied from the Court Blue board (docs/design/court-blue/Main.dc.html).
 * Replace with real data when the API provides it. Data only, no styling.
 */
export type SampleSlotTime = { label: string; available: boolean }

const t = (label: string, available: boolean): SampleSlotTime => ({ label, available })

export const SAMPLE_CONTENT = {
  quick: [
    { label: "Book a court", icon: "M4 5h16v14H4zM4 12h16M12 5v14" },
    { label: "Open Play", icon: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3 3-5 6-5s6 2 6 5M14 15c3 0 8 1 8 5" },
    { label: "Venues", icon: "M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" },
    { label: "Open tonight", icon: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z" },
  ],
  phoneSlots: [
    { venue: "Baseline Club", court: "Court 2", times: [t("6 PM", false), t("7 PM", true), t("8 PM", true)] },
    { venue: "Apex Racquet", court: "Court 1", times: [t("6 PM", true), t("7 PM", false), t("9 PM", true)] },
  ],
  tonight: [
    { tag: "COURT · 7:00 PM", title: "Baseline Club, Court 2", where: "IT Park, Lahug", cta: "Book now" },
    { tag: "OPEN PLAY · 7:30 PM", title: "Intermediate doubles", where: "Apex Racquet Center · 2 spots left", cta: "Join game" },
    { tag: "COURT · 8:00 PM", title: "Mactan Dink Pavilion", where: "Lapu-Lapu · Court 4", cta: "Book now" },
  ],
  ticker: [
    "Open Play tonight in IT Park",
    "Live court availability",
    "Instant confirmation",
    "New venue: Mactan Dink Pavilion",
    "Indoor AC courts in Banilad",
    "Open Play tonight in IT Park",
  ],
  features: [
    { title: "Book a court", body: "Live availability from every partner venue. Pick a slot and it’s yours, confirmed instantly.", cta: "Find a slot", icon: "M4 5h16v14H4zM4 12h16M12 5v14" },
    { title: "Join Open Play", body: "Solo or short a player? Claim a spot in a session matched to your skill level.", cta: "Browse sessions", icon: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3 3-5 6-5s6 2 6 5M14 15c3 0 8 1 8 5" },
    { title: "Instant confirmation", body: "No waiting on a Messenger reply. Your slot is locked in the moment you book, with reminders before you play.", cta: "How booking works", icon: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z" },
    { title: "Discover venues", body: "Indoor AC, shaded or outdoor. Compare venues across Cebu, Mandaue and Mactan.", cta: "Explore venues", icon: "M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" },
  ],
  sessions: [
    { time: "6:00 PM", level: "Beginner", venue: "The Baseline Club", area: "IT Park, Lahug", fill: "50%", spots: "4 of 8 spots left" },
    { time: "7:00 PM", level: "Intermediate", venue: "Apex Racquet Center", area: "Banilad", fill: "75%", spots: "2 of 8 spots left" },
    { time: "7:30 PM", level: "Advanced", venue: "Mactan Dink Pavilion", area: "Lapu-Lapu", fill: "88%", spots: "1 spot left" },
    { time: "8:00 PM", level: "All levels", venue: "Ayala Courtyard", area: "Cebu Business Park", fill: "25%", spots: "6 of 8 spots left" },
  ],
  steps: [
    { n: "1", title: "Find", body: "Search by area and time. Every opening you see is live from the venue.", phoneBody: "Search by area and time. Every opening is live from the venue." },
    { n: "2", title: "Book or join", body: "Reserve the whole court or claim a spot in Open Play.", phoneBody: "Reserve the whole court or claim a spot in Open Play." },
    { n: "3", title: "Play", body: "Instant confirmation and a reminder before you play.", phoneBody: "Instant confirmation and a reminder before you play." },
  ],
  owner: {
    // "Players pay upfront" dropped from the board: payments are not built (PRODUCT.md).
    bullets: [
      { b: "Courts always in sync.", r: "Online and walk-in bookings on one live calendar." },
      { b: "Fewer no-shows.", r: "Players get reminders before their slot." },
      { b: "Fill quiet hours.", r: "Turn empty courts into Open Play sessions players can join." },
      { b: "One dashboard.", r: "Owners and staff manage courts, pricing and sessions in one place." },
    ],
    // Phone copy; board says "online payments", dropped (not built).
    phoneBody: "Live calendar, reminders, fewer no-shows and Open Play to fill quiet hours.",
    dashTitle: "Today · Baseline Club",
    dashHours: ["5P", "6P", "7P", "8P", "9P"],
    // b = booking, o = open play, f = free
    dash: [
      { court: "Court 1", cells: "bbofb" },
      { court: "Court 2", cells: "fbboo" },
      { court: "Court 3", cells: "oobfb" },
      { court: "Court 4", cells: "bfbbf" },
    ],
  },
  testimonial: {
    quote: "Real-time availability and instant online booking increased our court occupancy and cut no-shows dramatically.",
    author: "Apex Racquet Center",
    venue: "Banilad, Cebu",
    initials: "AR",
  },
}
