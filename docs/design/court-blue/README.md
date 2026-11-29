# Court Blue redesign: design reference

These files are the approved mockups for the public site redesign, exported from the
claude.ai design canvas ("RallyHub Redesign · Final", Version 26) on 2026-11-08.
They are the spec. When code and mockup disagree, the mockup wins.

Open a file in a browser to read it. They are Claude Design `.dc.html` files: plain HTML
with inline styles, plus a small script at the bottom that fills the `{{…}}` lists. The
values inside those scripts (copy, chip labels, venue names) are part of the spec too.

## Boards

| File | What it is | Width | Route |
|---|---|---|---|
| `Main.dc.html` | Lander A, desktop. Theme `courtBlue`, hero `split` | 1440 | `/` |
| `MobileLander.dc.html` | Lander A, phone | 390 | `/` |
| `SignIn.dc.html` | Sign in, split blue panel | 1440 | `/sign-in` |
| `MobileSignIn.dc.html` | Sign in, phone | 390 | `/sign-in` |
| `SignUp.dc.html` | Sign up, centered card, Play / List a venue picker | 1440 | `/sign-up` |
| `Marketplace.dc.html` | Venues grid with filter sidebar (default view) | 1440 | `/venues` |
| `MarketplaceMap.dc.html` | Venues list + map | 1440 | `/venues?view=map` |
| `MobileMarketplace.dc.html` | Venues, phone, filter drawer | 390 | `/venues` |
| `VenueBooking.dc.html` | Venue page with whole-day availability grid | 1440 | `/venues/[slug]` |
| `MobileBooking.dc.html` | Venue page, phone (Book / Open Play / About tabs) | 390 | `/venues/[slug]` |
| `Booked.dc.html` | Booking confirmed | 1440 | `/bookings/confirmed` |
| `MobileBooked.dc.html` | Booking confirmed, phone | 390 | `/bookings/confirmed` |

## Decisions the mockups don't show

- **No split pay** anywhere: no bill splitting, no per-player payment tracker.
- **No Morning / Afternoon / Evening switch** on booking. The grid shows the whole day in one
  scroll box. For today it starts at the current hour, and earlier hours sit behind
  "Show N earlier hours (already passed)". Morning, Afternoon and Evening are row tags only.
- Booking is multi-select across any courts. The subtitle is exactly
  "Select one or more slots, across any courts."
- The venue page layout is our own, not picklehub's. Keep the map, description, amenities,
  hours and contact.
- `[PRICE]`, `[REF]`, `[CODE]`, `[POLICY]`, `[PAYMENT METHOD]` and the other bracketed values
  are deliberate. Never ship invented prices, phone numbers, hours or policies. Use the real
  value from existing data, or leave the element out.
- Court pictures are drawn courts (a coloured tile with white court lines), not photos.
- The `theme` and `hero` props in `Main.dc.html` are canvas switches. Build only
  `courtBlue` + `split`.
