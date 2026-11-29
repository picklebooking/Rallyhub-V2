export const HOME_CONTENT = {
  quick: [
    { label: "Book a court", icon: "M4 5h16v14H4zM4 12h16M12 5v14" },
    {
      label: "Open Play",
      icon: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3 3-5 6-5s6 2 6 5M14 15c3 0 8 1 8 5",
    },
    {
      label: "Venues",
      icon: "M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
    },
  ],
  features: [
    {
      title: "Book a court",
      body: "See live availability, choose your slots, and send a booking request to the venue.",
      cta: "Find a slot",
      icon: "M4 5h16v14H4zM4 12h16M12 5v14",
    },
    {
      title: "Join Open Play",
      body: "Join a public session or use a shared link to find players for a game.",
      cta: "Browse sessions",
      icon: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3 3-5 6-5s6 2 6 5M14 15c3 0 8 1 8 5",
    },
    {
      title: "Venue confirmation",
      body: "Pick your slots, tap “I’ve paid” after you pay, and the venue confirms your booking.",
      cta: "How booking works",
      icon: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
    },
    {
      title: "Discover venues",
      body: "Compare court rates, facilities, and availability across Cebu, Mandaue, and Mactan.",
      cta: "Explore venues",
      icon: "M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
    },
  ],
  steps: [
    {
      n: "1",
      title: "Choose a court",
      body: "Compare venues and check their live court availability.",
      phoneBody: "Choose a venue and court.",
    },
    {
      n: "2",
      title: "Pick your slots",
      body: "Select your times, reserve them, then pay the venue directly.",
      phoneBody: "Pick your times and pay the venue.",
    },
    {
      n: "3",
      title: "Venue confirms",
      body: "Tap “I’ve paid” after you pay. The venue reviews your payment and confirms your booking.",
      phoneBody:
        "Tap “I’ve paid” after you pay. The venue confirms your booking.",
    },
  ],
  owner: {
    bullets: [
      {
        b: "Manage your courts.",
        r: "Keep venue details, court status, and payment instructions up to date.",
      },
      {
        b: "Review booking requests.",
        r: "Check submitted payment proof before confirming a reservation.",
      },
      {
        b: "Share Open Play links.",
        r: "Invite players to join a session at your venue.",
      },
    ],
    phoneBody:
      "Manage courts, review booking requests, and share Open Play links.",
    dashTitle: "Example court schedule",
    dashHours: ["5P", "6P", "7P", "8P", "9P"],
    dash: [
      { court: "Court 1", cells: "bbofb" },
      { court: "Court 2", cells: "fbboo" },
      { court: "Court 3", cells: "oobfb" },
      { court: "Court 4", cells: "bfbbf" },
    ],
  },
} as const
