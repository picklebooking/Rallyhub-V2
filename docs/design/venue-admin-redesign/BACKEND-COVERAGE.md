# Backend coverage for the venue-admin redesign

Rule: **backed** elements are wired to real data. **Not backed** elements keep the designed layout, get a
`ComingSoonBadge`, show "—" or an equal-size empty state, and have disabled controls. (Audit notes that say
"hide it" mean: do not fake it. Under the prompt's rule, render it badged and disabled instead, except where
the audit says the concept does not exist at all, e.g. "Internal" events, where the legend entry is dropped.)
Where the design shows a value the API relabels (e.g. "net revenue"), use the honest label of the real source.

Sources: `dash` = `packages/shared/api/venue-dashboard.d.ts` (GET venues/:id/dashboard, /dashboard/pulse);
`sched` = `venue-schedule.d.ts` (GET venues/:id/schedule, max 14 days; only slot-blocking statuses);
`clos` = `venue-closures.d.ts` (GET/POST/PATCH/DELETE venues/:id/closures); `resv` = `reservations.d.ts`
(GET venues/:id/reservations, POST reservations/:ref/confirm|reject, GET :ref/proof/receipt-url);
`op` = `venue-open-play.d.ts` (GET venues/:id/open-play).

## Cross-cutting (shell)

| Element | Backed? | Source | Treatment |
| --- | --- | --- | --- |
| Top-bar search ⌘K | no | none | Disabled input + badge (done in shell) |
| Notification bell + dot | no | none | Disabled, no dot (done in shell) |
| Payments count in sidebar | yes | `dash.kpis.paymentsToVerify.count` | Wired |
| "Venue is live / View public page" | yes | `ManagedVenue.slug`, status | Wired |
| Account chip | yes | session user | Wired; role label is generic "Venue team" (no per-venue role in session) |
| Help center | no | none | Disabled + badge |
| Booking facts | n/a | `resv` | `ReservationResponse` has no booking type, payment method or player phone. `openPlay` non-null marks Open Play. No manual/internal booking, walk-in, owner cancel or reschedule endpoint exists. |

## Overview (Main.dc.html)

| Element | Backed? | Source | Note |
| --- | --- | --- | --- |
| Eyebrow date, venue name subtitle | yes | `dash.date`, `dash.timezone`, venue | Format in venue timezone |
| Period toggle Today / 7 days / 28 days | no | none | Dashboard is single-day. Disabled + badge |
| Export | no | none | Disabled + badge |
| Add booking | no | none | No manual booking endpoint. Disabled + badge |
| Payment banner, Review payments link | yes | `dash.kpis.paymentsToVerify` | Dismiss is client-only |
| KPI Today's bookings value | yes | `dash.kpis.bookings.total` | Footnote: "N confirmed, M not yet paid" |
| Bookings sparkline, "+3 vs last Tuesday" | no | none | Omit sparkline/delta (render "—") |
| KPI revenue | partial | `dash.kpis.revenue` (today) / `pulse.revenue` (month) | Not "net", not 28 days. Label honestly, e.g. "Revenue today" with `revenueDeltaPercent` "vs same weekday last week" and 7-day sparkline from `revenueByDay` |
| KPI Court utilization + bar + "x of y hours" | yes | `dash.kpis.utilization`, `courtHoursBooked/Open` | null when closed → "—" |
| KPI Needs your action | partial | derived | payments to verify + not-yet-paid + active closures, client-side |
| Revenue chart + 7D/28D/90D toggle + previous period | partial | `pulse.daily`, `previousRevenue` | Month-to-date vs last month, cumulative. Range toggle unbacked: disabled + badge |
| Revenue breakdown (court/open play/platform fee/net/remittance/sessions) | no | none | Replace rows with `pulse.revenue`, `previousRevenue`, `deltaPercent`, `awaiting{count,value}`; fee/remittance rows badged "—" |
| Courts today timeline | partial | `dash.courts[].blocks`, `openWindow` | Colour by `ReservationStatus`; no Open Play/Internal typing; no court type ("Indoor") label |
| Needs attention rows | partial | `dash`, `clos` | Payments yes; pending booking derivable from AWAITING_PAYMENT blocks; closures yes |
| Setup checklist | partial | derived | Existing `setup-checklist` logic (venue status, photos, payment settings, booking settings) |
| Peak hours, Top players | no | none | Badged empty states |
| Upcoming Open Play | partial | `op` | Seats/capacity yes; no skill level |

## Calendar (Calendar.dc.html)

| Element | Backed? | Source | Note |
| --- | --- | --- | --- |
| Share | no | none | Disabled + badge |
| Add booking | no | none | Disabled + badge |
| Block court | yes | `clos` POST | `CLOSURE_BOOKING_CONFLICT` carries references |
| Day / Week / Month | partial | `sched` (max 14 days) | Day, Week yes; Month disabled + badge |
| Show cancelled toggle | no | none | Schedule excludes cancelled/expired. Disabled + badge |
| Date navigation | yes | `sched` from/to | |
| Grid, times, courts | yes | `sched.days[].openWindow`, `courts[]` | No court type |
| Booking blocks | partial | `sched` blocks | Paid=CONFIRMED, Awaiting proof=PAYMENT_SUBMITTED, Awaiting payment=AWAITING_PAYMENT; "in progress" from now |
| Open Play blocks | partial | `op` joined to `sched` | Seats yes; no level |
| Internal events | no | none | Drop swatch and legend entry |
| Closure blocks | yes | `sched.days[].closures` | |
| Legend | partial | n/a | Remove Internal |
| Closures list, Add, edit/delete | yes | `clos` GET/POST/PATCH/DELETE | |

## Bookings (Bookings.dc.html)

| Element | Backed? | Source | Note |
| --- | --- | --- | --- |
| Export CSV | no | none | Disabled + badge |
| Manual booking | no | none | Disabled + badge |
| KPI Confirmed (month) | partial | `resv` total with status+range, pageSize=1 | One request per KPI |
| KPI Today | yes | `dash.kpis.bookings` | |
| KPI Awaiting payment | yes | `dash.kpis.paymentsToVerify.count` | |
| KPI Completed | no | none | No COMPLETED status. "—" + badge |
| Search | partial | `resv` `q` | reference, player name, email (not court). Placeholder reflects that |
| Date range | yes | `resv` from/to | |
| Court filter | no | none | No `courtId` in query. Disabled + badge |
| List / Cards / Calendar view switch | partial | frontend | List backed; Cards reuse data; Calendar links to Calendar |
| Status tabs | partial | `resv` status | AWAITING_PAYMENT, PAYMENT_SUBMITTED, CONFIRMED, CANCELLED, EXPIRED. No Completed tab (disabled + badge) |
| Select-all / row checkboxes | no | none | No bulk API. Disabled |
| Columns Player, ID, Court, Date/time, Amount, Status | yes | `resv` | |
| Column Type | partial | `resv.openPlay` | Player vs Open Play only |
| Column Payment | partial | `proof`, `needsProof`, `status` | No method (QR/cash): state only |
| Row actions confirm/reject, receipt | yes | `venue-admin.ts`, `proof/receipt-url` | Only for PAYMENT_SUBMITTED; no cancel/refund/reschedule |
| Pagination | yes | `resv` page/pageSize/total | |

## Open Play (OpenPlay.dc.html)

Source: `GET venues/:id/open-play?from&to` (`venue-open-play.d.ts`), `lib/api/venue-open-play.ts`, `use-venue-open-play.ts`. Controller also has `PATCH :bookingId/visibility`, `POST :bookingId/cancel`, `PATCH :bookingId/enable`; no venue-admin web wrappers confirmed.

| Element | Backed? | Source | Note |
| --- | --- | --- | --- |
| Week picker | yes | open-play from/to | client paging |
| Create game | partial | no create endpoint (enable on an existing booking) | Disabled + badge |
| KPI Games this week, Seats filled, Open seats | yes | `games`, `capacity`, `confirmedSeats` | computed client-side |
| KPI delta vs last week | partial | second query | "—" + badge unless computed from two ranges |
| KPI Seat revenue | no | no seat price | "—" + badge, never invent a price |
| Search host/court, Visibility filter | yes | `hostName`, `court.name`, `isPublic` | client-side |
| Skill level filter + Level column | no | none | Disabled filter + badge; column shows "—" |
| Tabs Upcoming, Needs players, Past | yes | time/seats | client-side |
| Tab Cancelled | no | no game status | Disabled + badge |
| Table Game, Host, Seats, Visibility | yes | `start/end/court/hostName/seats/isPublic` | host null → "Unknown host" |
| Per-player price column | no | none | "—" + badge on header |
| Status chip | partial | derived | full / needs players / past |
| Row actions | partial | visibility/cancel endpoints | Wire only if wrapper added in lane; else disabled + badge |
| Copy public games link | partial | public route | client-only |

## Courts (Courts.dc.html)

Source: `/courts` CRUD, `CourtResponse {name, status}`, `venue-courts.ts`, `use-courts.ts`.

| Element | Backed? | Source | Note |
| --- | --- | --- | --- |
| Add court: name | yes | `POST /courts` | |
| Add court: Surface, Setting (indoor/outdoor) | no | none | Disabled fields + badge |
| KPI Total courts, Bookable now | yes | courts list | subtitle "All indoor" not backed |
| KPI Under maintenance | partial | MAINTENANCE count | count only |
| KPI Avg weekly utilization | no | none | "—" + badge |
| Card: name, status chip, bookable toggle (ACTIVE/INACTIVE), maintenance/reopen, rename, delete | yes | `PATCH/DELETE /courts/:id` | "In use" derived or dropped; add Inactive chip |
| Card: surface/setting line | no | none | "—" + badge |
| Card: utilization bar, Reopens time | no | none | "—" + badge |
| Card: next booking | partial | schedule/dashboard | optional |
| Card: rate line | partial | venue-level rates only | show venue rate, never per-court |

## Rates and hours (Rates.dc.html)

Source: `PUT /venues/:id/booking-settings` (`WeeklyHours`, `startAlignment`, `min/maxDurationHours`, `horizonDays`; DELETE resets), `PUT /venues/:id/payment-settings` (`hourlyRate`, `eveningRate`, `eveningStartsAtMinute`).

| Element | Backed? | Source | Note |
| --- | --- | --- | --- |
| Copy from another venue | no | none | Disabled + badge |
| Per-day open toggle, opens/closes, apply Monday to all, timezone | yes | booking-settings | |
| Slot length | partial | `startAlignment` HOUR/HALF_HOUR | 60/30 min only; 90 min option disabled + badge |
| Longest/shortest booking, book N days ahead, Reset to default | yes | booking-settings | longest hint: "per booking" |
| Minimum notice, Free cancellation, Hold unpaid slots, Auto-confirm | no | none | Disabled + badge |
| Rates table: base + evening band (start time) | partial | payment-settings | two bands only |
| Rows: Weekend band, Court surcharge, Applies to/Days columns, Add/Remove band | no | none | Disabled/static + badge |
| "What players see" preview | yes | settings (hours, rates, horizon) | cancellation line not backed |
| Pricing insight card, See peak hours | no | none | Badged empty state |
| Unsaved-changes bar | yes | client form; two PUTs, handle partial failure | |

## Team (Team.dc.html)

Source: `GET/POST/DELETE /venues/:id/team`, `venue-team.d.ts` (`role` OWNER|STAFF, `scope`, `canRemove`, `isYou`, `canManage`).

| Element | Backed? | Source | Note |
| --- | --- | --- | --- |
| Members table: name, email, role chip, access (scope), You, Remove | yes | venue-team | Remove only when `canRemove` |
| Invite form: email | partial | `POST /team {email}` | Adds an existing RallyHub user; no email sent. Copy must say so. Button label stays per design where it is still accurate |
| Invite: Role select, Access select | no | request has no role/scope | Disabled + badge, static "Staff" |
| Status column (Active/Invited), Last active, Resend invite, "expire after 7 days" | no | none | Column cells "—" + badge; no invite concept |
| Search members | no | none | client-side filter is allowed |
| "What each role can do" | no | static copy | keep only verified claims |

## Venue settings (Settings.dc.html)

Source: `GET/PATCH /venues/:id`, images API (kinds `logo`, `cover`), existing `components/settings/*`, `use-venue-settings.ts`.

| Element | Backed? | Source | Note |
| --- | --- | --- | --- |
| Name, about, contact email/phone, website, address, city | yes | `UpdateVenueRequest` | counter 500 is client-only |
| Slug / public link | partial | `UpdateVenueRequest.slug` | show real public route; editable only if lane adds field |
| Timezone | partial | `UpdateVenueRequest.timezone` | read-only or select |
| Cover + logo upload | yes | images API | |
| Multi-photo gallery, reorder | no | none | Disabled + badge |
| Tabs Profile/Photos/Location | yes (anchors) | n/a | |
| Notifications tab | no | none | Disabled + badge |
| Save changes, Preview public page, Copy link | yes | | |
| Visibility: Live chip | partial | `status` | read-only chip |
| Accepting bookings toggle | no | none | Disabled + badge (do not wire to status) |
| Profile strength checklist | partial | derived client-side | photos-count item not backed |
| Close this venue | no | none | Disabled + badge |

## Payments (Payments.dc.html)

Source: `GET venues/:id/reservations`, confirm/reject, `proof/receipt-url`, dashboard `paymentsToVerify`, pulse.

| Element | Backed? | Source | Note |
| --- | --- | --- | --- |
| Payment settings link | yes | route | |
| Export | no | none | Disabled + badge |
| KPI Collected this month | partial | pulse | label "Confirmed revenue this month" |
| KPI Awaiting review | partial | `paymentsToVerify`; amount = sum of PAYMENT_SUBMITTED `total` | |
| KPI Verified today | partial | derived from `confirmedAt` | |
| KPI Refunded | no | none | "—" + badge |
| Tabs Needs review, Verified, All | yes | status filter | counts: one request each |
| Tab Rejected | no | no REJECTED status | Disabled + badge |
| Table player/ref, booking (first item +N), amount, uploaded | yes | | |
| Method chip (GCash/Maya) | no | none | Show proof reference number instead; column badge |
| Proof, Verify, Reject (optional reason) | yes | | |
| Verify all | no | none | Disabled + badge |
| Pagination | yes | | |
| Payment methods card | partial | `qrUrl`, `hasQr` | label "Payment QR" |
| Next remittance card | no | none | "—" + badge |

## Payment settings (PaymentSettings.dc.html)

Source: `GET/PUT /venues/:id/payment-settings`, QR upload endpoints. One QR per venue; `paymentMode` read-only.

| Element | Backed? | Source | Note |
| --- | --- | --- | --- |
| GCash card QR preview + Replace QR | yes | `qrUrl`, upload-url + PUT | rename "Payment QR" |
| GCash enabled toggle, account name, mobile number | no | none | Disabled + badge |
| Maya card, Bank transfer card | no | none | Whole card disabled + badge |
| Hold unpaid slots, Require proof, Notify staff | no | none | Disabled + badge |
| "What players see" preview | partial | QR + sample amount | |
| Rates (hourly, evening, evening start) | yes | payment-settings | not in design; keep in Rates page, link here |
| paymentMode | partial | read-only | info only |
| Save changes | partial | PUT rates only; QR saves immediately | |
| Back to payments | yes | route | |
